/** A record the server flagged as demo data (the app store review environment). The server decides, so renaming cannot hide it. */
export function isDemoRecord(record: { readonly is_demo?: boolean | null }): boolean {
  return record.is_demo === true;
}
