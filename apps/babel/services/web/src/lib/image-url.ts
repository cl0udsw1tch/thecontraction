export const imageUrl = (paperId: string, file: string) => `/api/papers/${paperId}/images/${encodeURIComponent(file)}`;
