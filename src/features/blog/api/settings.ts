import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { BlogSettings } from '../types'
import { toSettings } from './converters'

const settingsDoc = () => doc(db, 'settings', 'blog')

export async function getBlogSettings(): Promise<BlogSettings> {
  return toSettings((await getDoc(settingsDoc())).data())
}

/** Solo admin */
export async function setMembersCanPost(membersCanPost: boolean): Promise<void> {
  await setDoc(settingsDoc(), { membersCanPost })
}
