import React from 'react';
import './desktop-window.css';

export function DesktopCloseButton({inDialog=false}){
 if(!window.desktopWorkbench?.closeWindow)return null;
 return <button type="button" className={`desktop-close${inDialog?' desktop-dialog-close':''}`} aria-label="退出程序" title="退出程序" onClick={()=>window.desktopWorkbench.closeWindow()}><span aria-hidden="true">×</span></button>;
}

export default function DesktopWindow({children}){
 if(!window.desktopWorkbench?.closeWindow)return children;
 return <div className="desktop-app"><div className="desktop-titlebar"><div className="desktop-drag-area" title="拖动移动窗口"/><DesktopCloseButton/></div>{children}</div>;
}
