import Dexie, { Table } from 'dexie'

export type DBUser = { id?: number; email: string; name?: string; avatar?: string; createdAt: number; provider?: 'email'|'google'|'facebook'|'apple'; passwordHash?: string }
export type DBBook = { id: string; title: string; series?: string; languages: string[]; rating?: number; cover?: string; description?: string }
export type DBTrack = { id: string; title: string; url: string; theme?: string; cover?: string }
export type DBImage = { id?: number; url: string; kind: 'cover'|'carousel'|'illustration'|'logo'; refId?: string }
export type DBAttachment = { id?: number; bookId: string; chapterId?: string; type: 'image'|'video'|'audio'|'illustration'; title?: string; url: string; lang?: 'fr'|'en'|'any'; createdAt: number }

class WillyreadDB extends Dexie {
  users!: Table<DBUser, number>
  books!: Table<DBBook, string>
  tracks!: Table<DBTrack, string>
  images!: Table<DBImage, number>
  attachments!: Table<DBAttachment, number>
  constructor(){
    super('willyread')
    this.version(2).stores({
      users: '++id, email, createdAt',
      books: 'id, series, title',
      tracks: 'id, theme, title',
      images: '++id, kind, refId',
      attachments: '++id, bookId, chapterId, type, lang'
    })
  }
}

export const db = new WillyreadDB()

export async function seedIfEmpty(opts: { books?: DBBook[], tracks?: DBTrack[], images?: DBImage[], attachments?: DBAttachment[] } = {}){
  const bc = await db.books.count()
  const tc = await db.tracks.count()
  if (bc === 0 && opts.books?.length){ await db.books.bulkAdd(opts.books) }
  if (tc === 0 && opts.tracks?.length){ await db.tracks.bulkAdd(opts.tracks) }
  if (opts.images?.length){ const ic = await db.images.count(); if (ic===0) await db.images.bulkAdd(opts.images) }
  if (opts.attachments?.length){ const ac = await db.attachments.count(); if (ac===0) await db.attachments.bulkAdd(opts.attachments) }
}
