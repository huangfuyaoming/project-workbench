// Legacy files contain successive note snapshots. The current app keeps only
// the last saved document per project, including when an old backup is restored.
export function currentNoteState(state) {
 const latest=new Map();
 for(const note of state.notes||[])latest.set(note.projectId,note);
 const notes=(state.notes||[]).filter(note=>latest.get(note.projectId)===note);
 const history=state.history.filter(entry=>entry.label!=='保存情况说明');
 return {...state,notes,history};
}
