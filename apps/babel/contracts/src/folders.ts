import { z } from "zod";

export const folderNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .refine((name) => !name.includes("\0"));

export const folderSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  /** The folder it is inside, or null at the top. */
  parentId: z.uuid().nullable(),
});
export type Folder = z.infer<typeof folderSchema>;

/** Answer to `GET /api/folders`. */
export const folderListSchema = z.object({ folders: z.array(folderSchema) });

/** `POST /api/folders` */
export const createFolderSchema = z.strictObject({ name: folderNameSchema, parentId: z.uuid().nullable() });
export type CreateFolder = z.infer<typeof createFolderSchema>;

/** `PATCH /api/folders/:id` */
export const changeFolderSchema = createFolderSchema;
export type ChangeFolder = CreateFolder;
