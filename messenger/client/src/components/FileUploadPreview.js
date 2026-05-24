import React from 'react';
import { formatFileSize } from '../utils';

export default function FileUploadPreview({ file, onRemove }) {
  return (
    <div style={{
      padding:'10px 12px',background:'rgba(108,99,255,0.08)',borderRadius:'10px 10px 0 0',
      marginBottom:8,display:'flex',alignItems:'center',gap:10,
      border:'1px solid rgba(108,99,255,0.2)',borderBottom:'none'
    }}>
      {file.type==='image' && (
        <img src={file.url} alt="" style={{width:50,height:50,objectFit:'cover',borderRadius:8}} />
      )}
      {file.type==='video' && (
        <video src={file.url} style={{width:50,height:50,objectFit:'cover',borderRadius:8}} />
      )}
      {(file.type==='audio'||file.type==='file') && (
        <div style={{width:50,height:50,background:'rgba(255,255,255,0.05)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.5rem'}}>
          {file.type==='audio'?'🎵':'📎'}
        </div>
      )}
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:'0.85rem',color:'#e8e8f0',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{file.file.name}</div>
        <div style={{fontSize:'0.75rem',color:'#5a5a7a'}}>{formatFileSize(file.file.size)}</div>
      </div>
      <button onClick={onRemove} style={{
        width:28,height:28,border:'none',borderRadius:8,background:'rgba(248,113,113,0.15)',
        color:'#f87171',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.9rem'
      }}>✕</button>
    </div>
  );
}
