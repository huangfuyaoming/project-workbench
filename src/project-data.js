// Include descendants from each snapshot, including children present only in an old backup.
export function projectBranchIds(projects, roots) {
 const ids=new Set(roots);
 let changed=true;
 while(changed){changed=false;for(const p of projects){if(ids.has(p.parentId)&&!ids.has(p.id)){ids.add(p.id);changed=true;}}}
 return ids;
}
export function removeProjectData(state, roots) {
 const ids=projectBranchIds(state.projects,roots);
 const taskIds=new Set(state.tasks.filter(t=>ids.has(t.projectId)).map(t=>t.id));
 return {...state,
  projects:state.projects.filter(p=>!ids.has(p.id)),
  tasks:state.tasks.filter(t=>!ids.has(t.projectId)),
  records:state.records.filter(r=>!taskIds.has(r.taskId)&&!ids.has(r.projectId)),
  history:state.history.filter(h=>!ids.has(h.projectId)&&!ids.has(h.taskId)&&!taskIds.has(h.taskId)),
  ...(state.notes?{notes:state.notes.filter(n=>!ids.has(n.projectId))}:{})
 };
}
