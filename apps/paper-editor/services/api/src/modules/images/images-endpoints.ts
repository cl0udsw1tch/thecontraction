import express, { Router } from "express";
import { z } from "zod";
import { ApiError, paperId, parse } from "../../errors.js";
import { IMAGE_EXTENSIONS, type ImagesService } from "./images-service.js";

const uploadQuery = z.object({ name: z.string().max(500).default("") });

export function imagesEndpoints(service: ImagesService): Router {
  const router = Router();
  const image = express.raw({ limit: "10mb", type: Object.keys(IMAGE_EXTENSIONS) });

  router.post("/papers/:id/images", image, async (request, response) => {
    const id = paperId(request.params.id);
    const { name } = parse(uploadQuery, request.query);
    // Anything but the accepted types is left unread by the parser
    if (!Buffer.isBuffer(request.body)) throw new ApiError(415, "unsupported_image", { accepted: Object.keys(IMAGE_EXTENSIONS) });
    if (request.body.length === 0) throw new ApiError(400, "empty_image");
    const mime = request.headers["content-type"]!.split(";")[0]!.trim().toLowerCase();
    response.status(201).json(await service.add(id, name, mime, new Uint8Array(request.body)));
  });

  router.get("/papers/:id/images/:name", async (request, response) => {
    const { mime, content } = await service.get(paperId(request.params.id), request.params.name);
    response.set({
      "Content-Type": mime,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // An SVG opened by itself is a page: this stops scripts in it
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
    });
    response.send(Buffer.from(content));
  });

  return router;
}
