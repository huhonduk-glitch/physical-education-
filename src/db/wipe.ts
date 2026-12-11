import Dexie from 'dexie'
import { IS_DEMO } from '../lib/demo'
import { AUTO_DB } from './autoBackup'
import { db } from './db'
import { docsDbName } from './docStore'

/** 전체 데이터 삭제: 기록 저장소 + 넣어 둔 자료 파일(PDF) + 업데이트 전 자동 백업(학생 자료 사본). 시연 모드는 실제 앱의 자동 백업을 건드리지 않는다 */
export async function wipeAll(): Promise<void> {
  await db.delete()
  await Dexie.delete(docsDbName())
  if (!IS_DEMO) await Dexie.delete(AUTO_DB)
}
