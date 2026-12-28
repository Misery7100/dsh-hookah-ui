// The archives that run while their page may go: their dialogs, wherever the pages stand (0128 row 29).
import { useState } from 'react'
import { kept } from './api.js'
import { ArchiveProject, ArchiveResolved, ArchiveThread } from './dialogs.jsx'

/** The view and the archive jobs live in `kept`, so dsh unmounting the page loses none of them (0128 rows 1, 29). */
export function useJobs(home, reload) {
  const [, setTick] = useState(0)
  Object.assign(kept, { home, reload, notify: () => setTick(n => n + 1) })
}

export function Jobs({ data, t }) {
  const { archive, projectArchive, bulkArchive } = kept, project = projectArchive && data?.projects.find(p => p.id === projectArchive.projectId)
  return <>
    {archive && <ArchiveThread job={archive} t={t} />}
    {bulkArchive && <ArchiveResolved job={bulkArchive} t={t} />}
    {project && <ArchiveProject project={project} job={projectArchive} t={t} />}
  </>
}
