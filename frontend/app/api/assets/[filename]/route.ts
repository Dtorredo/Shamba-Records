import { promises as fs } from 'fs'
import path from 'path'

const IMAGE_FILES: Record<string, { filePath: string; contentType: string }> = {
  'congo-peatlands.jpeg': {
    filePath: path.resolve(process.cwd(), '..', 'congo-peatlands.jpeg'),
    contentType: 'image/jpeg',
  },
  'great.webp': {
    filePath: path.resolve(process.cwd(), '..', 'great.webp'),
    contentType: 'image/webp',
  },
}

export async function GET(
  _: Request,
  { params }: { params: { filename: string } }
) {
  const asset = IMAGE_FILES[params.filename]

  if (!asset) {
    return new Response('Not found', { status: 404 })
  }

  try {
    const file = await fs.readFile(asset.filePath)

    return new Response(file, {
      headers: {
        'Content-Type': asset.contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
