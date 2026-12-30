// The dialogs a project's menu, gear and pages open, and the archives that run on: in dsh's layer over everything, which stays when the place they were opened from goes (0128 row 29, 0165 row 14).
import { useEffect, useState } from 'react'
import { kept, told } from './api.js'
import { ArchiveProject, ArchiveResolved, ArchiveThread } from './dialogs.jsx'
import { FactoryContext } from './fields.jsx'
import { usePanelState } from './live.js'
import { ProjectDialogs } from './Project.jsx'

/** Draws again when something in `kept` changes. */
export function useKept() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const tell = () => setTick(n => n + 1)
    told.add(tell)
    // What was set between the drawing and here.
    tell()
    return () => { told.delete(tell) }
  }, [])
}

/** What of a project the main view shows, while it does: the page, or one of its sessions. An archive that takes it away comes back to the page. */
export function useHome(place, projectId, sessionId) {
  useEffect(() => {
    if (place === undefined) return undefined
    const home = { place, projectId, sessionId }
    kept.home = home
    return () => { if (kept.home === home) kept.home = undefined }
  }, [place, projectId, sessionId])
}

export function Dialogs(props) {
  useKept()
  // The projects are read only while there is something to show.
  return (kept.archive ?? kept.bulkArchive ?? kept.projectArchive ?? kept.dialog) !== undefined && <Opened {...props} />
}

function Opened({ renderFactorySlot, t }) {
  const { data, reload } = usePanelState(), { archive, projectArchive, bulkArchive, dialog } = kept, named = job => job && data?.projects.find(p => p.id === job.projectId)
  const archived = named(projectArchive), project = named(dialog)
  return <FactoryContext.Provider value={renderFactorySlot}>
    {archive && <ArchiveThread job={archive} t={t} />}
    {bulkArchive && <ArchiveResolved job={bulkArchive} t={t} />}
    {archived && <ArchiveProject project={archived} job={projectArchive} t={t} />}
    {project && <ProjectDialogs key={project.id} project={project} data={data} dialog={dialog.dialog} dir={dialog.dir} reload={reload} t={t} />}
  </FactoryContext.Provider>
}
