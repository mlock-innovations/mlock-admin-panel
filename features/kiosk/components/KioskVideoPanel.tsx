'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useCan } from '@/lib/use-can';
import { cn } from '@/lib/utils';
import { UploadCancelledError, removeKioskIdleVideo, uploadKioskIdleVideo } from '../api/kiosk.api';
import {
  KIOSK_SCREEN_HEIGHT,
  KIOSK_SCREEN_WIDTH,
  KIOSK_VIDEO_MAX_BYTES,
  KIOSK_VIDEO_MIN_WIDTH,
  checkVideoFile,
  checkVideoSize,
  cropForKioskScreen,
  describeCrop,
} from '../lib/kiosk-video';
import { initialVideoPanelState, uploadStatusText, videoPanelReducer } from '../lib/kiosk-video-panel';
import { readVideoSize } from '../lib/kiosk-video-probe';
import { describeVideoSummary } from '../lib/kiosk-video-text';
import type { KioskIdleVideo } from '../types/kiosk.types';
import { KIOSK_VIDEO_PANEL_PERCENT, VideoScreen } from './VideoScreen';

const MAX_MEGABYTES = KIOSK_VIDEO_MAX_BYTES / (1024 * 1024);
// The kiosk screen is drawn at its real size and shrunk to this share, so the crop and the white panel are true to scale.
const PREVIEW_SCALE = 0.32;

const SAVED_NOTICE = 'Video saved. Kiosks pick it up within about a minute once the Video style is saved.';
const REMOVED_NOTICE = 'Video removed.';

interface KioskVideoPanelProps {
  /** The video saved on the server, if there is one. */
  video: KioskIdleVideo | null;
  /** Called after an upload or a removal, so the page loads what is now saved. */
  onChanged: () => Promise<void>;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message !== '' ? error.message : fallback;
}

function formatUploaded(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'on an unknown date';
  return `on ${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

function Problem({ text }: { text: string }) {
  return (
    <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-foreground">
      {text}
    </div>
  );
}

/** A file picker that looks like a button. Choosing the same file twice in a row still counts. */
function ChooseButton({ label, disabled, onFile }: { label: string; disabled: boolean; onFile: (file: File) => void }) {
  return (
    <label
      className={cn(
        buttonVariants({ variant: 'outline', size: 'sm' }),
        'cursor-pointer has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
      )}
    >
      <Upload aria-hidden="true" />
      {label}
      <input
        type="file"
        accept="video/mp4,.mp4"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

/** The kiosk screen at a third of its size, playing the chosen video with the white panel over it, as on the kiosk. */
function ScaledScreen({ src }: { src: string }) {
  return (
    <div
      role="img"
      aria-label="Preview of the video on the kiosk screen"
      className="shrink-0 overflow-hidden rounded-2xl border border-border"
      style={{ width: KIOSK_SCREEN_WIDTH * PREVIEW_SCALE, height: KIOSK_SCREEN_HEIGHT * PREVIEW_SCALE, position: 'relative' }}
    >
      <div style={{ width: KIOSK_SCREEN_WIDTH, height: KIOSK_SCREEN_HEIGHT, transform: `scale(${PREVIEW_SCALE})`, transformOrigin: 'top left' }}>
        <VideoScreen src={src} />
      </div>
    </div>
  );
}

export function KioskVideoPanel({ video, onChanged }: KioskVideoPanelProps) {
  // The panel checks the permission itself, so any page that shows it is protected.
  const canChange = useCan('app-content.change');
  const [state, dispatch] = useReducer(videoPanelReducer, initialVideoPanelState);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  // Counts the files chosen. A check that finishes for an older number is ignored.
  const choiceId = useRef(0);
  const previewUrlRef = useRef<string | null>(null);
  const uploadAbort = useRef<AbortController | null>(null);

  // On leaving the page: stop an upload that is still running, and let go of the chosen file's temporary address.
  useEffect(
    () => () => {
      uploadAbort.current?.abort();
      if (previewUrlRef.current !== null) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  const busy = state.phase === 'uploading' || state.phase === 'removing';

  /** Shows this temporary address (or none), and lets go of the previous one. */
  function showPreview(url: string | null): void {
    if (previewUrlRef.current !== null && previewUrlRef.current !== url) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  }

  async function handleFileChosen(file: File): Promise<void> {
    if (busy) return;
    choiceId.current += 1;
    const id = choiceId.current;
    showPreview(null);
    dispatch({ type: 'file-chosen', id, fileName: file.name });

    const fileCheck = checkVideoFile({ name: file.name, type: file.type, size: file.size });
    if (!fileCheck.ok) {
      dispatch({ type: 'refused', id, problem: fileCheck.problem });
      return;
    }

    const url = URL.createObjectURL(file);
    try {
      const size = await readVideoSize(url);
      if (choiceId.current !== id) {
        URL.revokeObjectURL(url);
        return;
      }
      const sizeCheck = checkVideoSize(size);
      if (!sizeCheck.ok) {
        URL.revokeObjectURL(url);
        dispatch({ type: 'refused', id, problem: sizeCheck.problem });
        return;
      }
      showPreview(url);
      dispatch({ type: 'accepted', id, file, size });
    } catch (error) {
      URL.revokeObjectURL(url);
      if (choiceId.current === id) dispatch({ type: 'refused', id, problem: messageOf(error, 'This video could not be read.') });
    }
  }

  function handleDiscard(): void {
    choiceId.current += 1;
    showPreview(null);
    dispatch({ type: 'discarded' });
  }

  async function handleUpload(): Promise<void> {
    if (state.phase !== 'ready' && state.phase !== 'failed') return;
    const controller = new AbortController();
    uploadAbort.current = controller;
    dispatch({ type: 'upload-started' });
    try {
      await uploadKioskIdleVideo(state.file, { signal: controller.signal, onProgress: (percent) => dispatch({ type: 'progress', percent }) });
      showPreview(null);
      dispatch({ type: 'uploaded', notice: SAVED_NOTICE });
      await onChanged();
    } catch (error) {
      if (error instanceof UploadCancelledError) dispatch({ type: 'upload-cancelled' });
      else dispatch({ type: 'upload-failed', problem: messageOf(error, 'The upload failed. Try again.') });
    } finally {
      uploadAbort.current = null;
    }
  }

  async function handleRemove(): Promise<void> {
    setConfirmingRemove(false);
    dispatch({ type: 'remove-started' });
    try {
      await removeKioskIdleVideo();
      dispatch({ type: 'removed', notice: REMOVED_NOTICE });
      await onChanged();
    } catch (error) {
      dispatch({ type: 'remove-failed', problem: messageOf(error, 'The video could not be removed. Try again.') });
    }
  }

  const chosen = state.phase === 'ready' || state.phase === 'uploading' || state.phase === 'failed' ? state : null;
  const showSaved = state.phase === 'idle' || state.phase === 'removing' || state.phase === 'remove-failed';

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-border p-4">
      <div>
        <p className="text-sm font-medium text-foreground">Your video</p>
        <p className="mt-1 text-xs text-muted-foreground">
          An MP4 with H.264 video, taller than wide, at least {KIOSK_VIDEO_MIN_WIDTH} pixels wide and up to {MAX_MEGABYTES} MB. It plays without sound, on a loop, and fills the
          whole screen, so its edges are cropped. A white panel with the QR code and the touch button covers the bottom {KIOSK_VIDEO_PANEL_PERCENT}%, so keep the important part in
          the upper part of the picture.
        </p>
      </div>

      {showSaved ? (
        video !== null ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-foreground">Saved video</p>
              <p className="text-xs text-muted-foreground">
                {describeVideoSummary(video)}, uploaded {formatUploaded(video.uploadedAt)}
              </p>
            </div>
            {canChange ? (
              <div className="flex gap-2">
                <ChooseButton label="Replace video" disabled={busy} onFile={(file) => void handleFileChosen(file)} />
                <Button type="button" variant="destructive" size="sm" disabled={busy} onClick={() => setConfirmingRemove(true)}>
                  <Trash2 aria-hidden="true" />
                  Remove
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">No video uploaded yet. Upload one to use the Video style.</p>
            {canChange ? <ChooseButton label="Choose a video" disabled={busy} onFile={(file) => void handleFileChosen(file)} /> : null}
          </div>
        )
      ) : null}

      {state.phase === 'checking' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Checking {state.fileName}{'\u2026'}</p>
          <Button type="button" variant="outline" size="sm" onClick={handleDiscard}>
            Cancel
          </Button>
        </div>
      ) : null}

      {state.phase === 'refused' ? (
        <div className="space-y-2">
          <Problem text={state.problem} />
          <div className="flex gap-2">
            <ChooseButton label="Choose another" disabled={false} onFile={(file) => void handleFileChosen(file)} />
            <Button type="button" variant="ghost" size="sm" onClick={handleDiscard}>
              Dismiss
            </Button>
          </div>
        </div>
      ) : null}

      {chosen !== null ? (
        <div className="flex gap-4">
          {previewUrl !== null ? <ScaledScreen src={previewUrl} /> : null}
          <div className="min-w-0 flex-1 space-y-2">
            <p className="truncate text-sm font-medium text-foreground">{chosen.file.name}</p>
            <p className="text-xs text-muted-foreground">{describeVideoSummary({ width: chosen.size.width, height: chosen.size.height, bytes: chosen.file.size })}</p>
            <p className="text-xs text-muted-foreground">{describeCrop(cropForKioskScreen(chosen.size))}</p>
            <p className="text-xs text-muted-foreground">The white panel is how the bottom of the screen will look. Its QR code here is a stand-in.</p>

            {chosen.phase === 'uploading' ? (
              <div className="space-y-2 pt-1">
                <Progress value={chosen.percent} aria-label="Upload progress" className="h-2" />
                <p role="status" className="text-xs text-muted-foreground">
                  {uploadStatusText(chosen.percent)}
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => uploadAbort.current?.abort()}>
                  Cancel upload
                </Button>
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                {chosen.phase === 'failed' ? <Problem text={chosen.problem} /> : null}
                <div className="flex flex-wrap gap-2">
                  {canChange ? (
                    <Button type="button" size="sm" onClick={() => void handleUpload()}>
                      <Upload aria-hidden="true" />
                      {chosen.phase === 'failed' ? 'Try again' : 'Upload this video'}
                    </Button>
                  ) : null}
                  <ChooseButton label="Choose another" disabled={false} onFile={(file) => void handleFileChosen(file)} />
                  <Button type="button" variant="ghost" size="sm" onClick={handleDiscard}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {state.phase === 'idle' && state.notice !== null ? (
        <p role="status" className="text-xs text-primary">
          {state.notice}
        </p>
      ) : null}
      {state.phase === 'remove-failed' ? <Problem text={state.problem} /> : null}

      <Dialog open={confirmingRemove} onOpenChange={setConfirmingRemove}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove the kiosk video?</DialogTitle>
            <DialogDescription>
              The video is deleted for every kiosk. If the Video style is saved, kiosks go back to the animation within about a minute. You can upload a video again at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmingRemove(false)}>
              Keep video
            </Button>
            <Button type="button" variant="destructive" onClick={() => void handleRemove()}>
              Remove video
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
