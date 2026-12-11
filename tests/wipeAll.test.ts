import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { AUTO_DB, listSnapshots, saveSnapshot } from '../src/db/autoBackup'
import { db } from '../src/db/db'
import { docsDbName, listDocs, saveDoc } from '../src/db/docStore'
import { wipeAll } from '../src/db/wipe'
import type { BackupFile } from '../src/db/backup'

describe('전체 데이터 삭제 (12-09 지시서: 자동 백업 · PDF 저장소까지)', () => {
  it('기록 · 자동 백업 사본 · 넣어 둔 PDF가 모두 지워진다', async () => {
    await db.settings.put({ key: 'schoolName', value: '가상고등학교' })
    await saveSnapshot({ format: 'pe-log-backup', version: 6, tables: {} } as unknown as BackupFile, '시험')
    await saveDoc('plan', new Blob(['%PDF-가상']), 3, '가상.pdf')
    expect((await listSnapshots()).length).toBe(1)
    expect((await listDocs()).length).toBe(1)

    await wipeAll()

    const names = (await indexedDB.databases()).map((d) => d.name)
    expect(names).not.toContain(AUTO_DB)
    expect(names).not.toContain(docsDbName())
    expect(names).not.toContain(db.name)
  })
})
