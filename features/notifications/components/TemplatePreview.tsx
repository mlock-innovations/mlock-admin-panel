import { Bell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buildTemplatePreview, inboxSubjectFor, type PreviewInput } from '../lib/template-display';

interface TemplatePreviewProps {
  values: PreviewInput;
}

interface PreviewTextProps {
  text: string;
  placeholder: string;
  className: string;
  placeholderClassName?: string;
}

function PreviewText({ text, placeholder, className, placeholderClassName = 'text-muted-foreground/60' }: PreviewTextProps) {
  if (text === '') return <p className={cn(className, placeholderClassName)}>{placeholder}</p>;
  return <p className={cn(className, 'whitespace-pre-wrap break-words')}>{text}</p>;
}

// A guide to what people will see, updated as the form is filled in.
export function TemplatePreview({ values }: TemplatePreviewProps) {
  const preview = buildTemplatePreview(values);
  const inboxSubject = preview.kind === 'email' ? inboxSubjectFor(preview.subject, preview.title) : null;

  return (
    <section aria-label="Template preview" className="space-y-3">
      <h3 className="text-sm font-medium text-foreground">Preview</h3>

      {preview.kind === 'push' ? (
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Bell className="size-3" aria-hidden="true" />
            </span>
            <span className="font-medium">MLock</span>
            <span aria-hidden="true">now</span>
          </div>
          <PreviewText text={preview.title} placeholder="Notification title" className="text-sm font-semibold text-foreground" />
          <PreviewText text={preview.body} placeholder="Your message appears here" className="mt-0.5 text-sm text-foreground/80" />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground">Subject</p>
            {inboxSubject !== null && inboxSubject.text !== '' ? (
              <>
                <p className="break-words text-sm font-medium text-foreground">{inboxSubject.text}</p>
                {inboxSubject.fromTitle ? (
                  <p className="text-xs text-muted-foreground">Uses the title because no subject was entered.</p>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-muted-foreground/60">Subject appears here</p>
            )}
          </div>

          {/* A real email looks the same in any theme, so this card keeps fixed email colours on purpose. */}
          <div className="overflow-hidden rounded-2xl border border-border shadow-xs">
            <div className="bg-neutral-950 px-5 py-4 text-lg font-bold tracking-tight text-white" aria-label="MLock">
              <span>M</span>
              <span className="text-green-500">L</span>
              <span>ock</span>
            </div>
            <div className="space-y-2 bg-white px-5 py-5">
              <PreviewText
                text={preview.title}
                placeholder="Title"
                className="text-base font-bold text-neutral-950"
                placeholderClassName="text-neutral-400"
              />
              <PreviewText
                text={preview.body}
                placeholder="Your message appears here"
                className="text-sm text-neutral-700"
                placeholderClassName="text-neutral-400"
              />
            </div>
            <div className="border-t border-neutral-200 bg-neutral-50 px-5 py-3 text-center text-xs text-neutral-500">
              <p>MLock LLP · India&apos;s Smart Locker Network</p>
              <p className="text-green-600">mlock.in</p>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        A guide to what people will see. The exact look depends on their phone or email app.
      </p>
    </section>
  );
}
