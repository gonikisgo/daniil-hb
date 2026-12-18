export function mediaUrl(path: string) {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, "");
}
