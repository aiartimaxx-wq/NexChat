import React, { useState } from 'react';
import Avatar from './Avatar';
import { formatFullTime, formatFileSize } from '../utils';
import api from '../api';
import toast from 'react-hot-toast';
import styled from 'styled-components';

const S = {
  Row: styled.div`
    display:flex;align-items:flex-end;gap:8px;margin:1px 0;
    flex-direction:${p=>p.own?'row-reverse':'row'};
    animation:fadeIn 0.2s ease;
  `,
  Bubble: styled.div`
    max-width:70%;min-width:80px;padding:9px 13px;border-radius:${p=>p.own?'16px 4px 16px 16px':'4px 16px 16px 16px'};
    background:${p=>p.own?'var(--sent-bubble)':'var(--recv-bubble)'};
    border:1px solid rgba(255,255,255,0.06);
    position:relative;cursor:pointer;transition:all 0.15s;
    &:hover{filter:brightness(1.1);}
  `,
  SenderName: styled.div`font-size:0.75rem;font-weight:600;color:#6c63ff;margin-bottom:4px;`,
  ReplyBox: styled.div`
    background:rgba(0,0,0,0.2);border-radius:8px;padding:6px 10px;margin-bottom:6px;
    border-right:3px solid #6c63ff;
  `,
  ReplyName: styled.div`font-size:0.7rem;color:#6c63ff;font-weight:600;margin-bottom:2px;`,
  ReplyText: styled.div`font-size:0.8rem;color:#9090b0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;`,
  Content: styled.div`font-size:0.92rem;color:#e8e8f0;line-height:1.5;word-break:break-word;`,
  Meta: styled.div`
    display:flex;align-items:center;gap:4px;margin-top:4px;
    font-size:0.7rem;color:rgba(255,255,255,0.3);justify-content:flex-end;
  `,
  Deleted: styled.div`font-size:0.85rem;color:#5a5a7a;font-style:italic;`,
  Image: styled.img`
    max-width:100%;border-radius:10px;display:block;cursor:zoom-in;
    max-height:300px;object-fit:cover;
  `,
  Video: styled.video`max-width:100%;border-radius:10px;display:block;max-height:280px;`,
  Audio: styled.audio`width:100%;margin:4px 0;`,
  FileCard: styled.div`
    display:flex;align-items:center;gap:10px;padding:8px;
    background:rgba(0,0,0,0.2);border-radius:10px;min-width:200px;
  `,
  ContextMenu: styled.div`
    position:fixed;z-index:1000;background:#1e1e30;border:1px solid rgba(255,255,255,0.1);
    border-radius:12px;padding:6px;min-width:150px;box-shadow:0 10px 40px rgba(0,0,0,0.5);
    animation:bounceIn 0.15s ease;
  `,
  MenuItem: styled.div`
    padding:9px 14px;border-radius:8px;cursor:pointer;font-size:0.88rem;color:#e8e8f0;
    display:flex;align-items:center;gap:8px;transition:background 0.15s;
    &:hover{background:rgba(255,255,255,0.05);}
  `,
};

export default function MessageBubble({ message: msg, isOwn, showAvatar, onReply }) {
  const [menu, setMenu] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(msg.content);
  const [lightbox, setLightbox] = useState(false);

  const handleContextMenu = (e) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };

  const closeMenu = () => setMenu(null);

  const handleEdit = async () => {
    closeMenu(); setEditing(true); setEditText(msg.content);
  };

  const saveEdit = async () => {
    try {
      await api.put(`/messages/${msg.chat_id}/${msg.id}`, { content: editText });
      setEditing(false);
    } catch { toast.error('خطا در ویرایش'); }
  };

  const handleDelete = async () => {
    closeMenu();
    if (!window.confirm('پیام حذف شود؟')) return;
    try {
      await api.delete(`/messages/${msg.chat_id}/${msg.id}`);
    } catch { toast.error('خطا در حذف'); }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(msg.content);
    toast.success('کپی شد');
    closeMenu();
  };

  const renderContent = () => {
    if (msg.deleted) return <S.Deleted>🚫 پیام حذف شده</S.Deleted>;

    switch(msg.type) {
      case 'image':
        return (
          <>
            <S.Image src={msg.file_url} alt="" onClick={()=>setLightbox(true)} loading="lazy" />
            {msg.content && msg.content !== msg.file_name && <S.Content style={{marginTop:6}}>{msg.content}</S.Content>}
          </>
        );
      case 'video':
        return <S.Video src={msg.file_url} controls />;
      case 'audio':
        return <S.Audio src={msg.file_url} controls />;
      case 'file':
        return (
          <S.FileCard>
            <span style={{fontSize:'1.5rem'}}>📎</span>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:'0.85rem',color:'#e8e8f0',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{msg.file_name}</div>
              <div style={{fontSize:'0.75rem',color:'#5a5a7a'}}>{formatFileSize(msg.file_size)}</div>
            </div>
            <a href={msg.file_url} download style={{color:'#6c63ff',fontSize:'1.2rem',textDecoration:'none'}}>⬇</a>
          </S.FileCard>
        );
      default:
        return editing
          ? <div>
              <textarea value={editText} onChange={e=>setEditText(e.target.value)}
                style={{width:'100%',background:'rgba(0,0,0,0.3)',border:'1px solid #6c63ff',borderRadius:8,color:'#e8e8f0',fontFamily:'inherit',padding:'6px',resize:'none',fontSize:'0.9rem'}}
                rows={3} autoFocus />
              <div style={{display:'flex',gap:6,marginTop:6}}>
                <button onClick={saveEdit} style={{padding:'4px 12px',background:'#6c63ff',border:'none',borderRadius:6,color:'#fff',cursor:'pointer',fontFamily:'inherit',fontSize:'0.8rem'}}>ذخیره</button>
                <button onClick={()=>setEditing(false)} style={{padding:'4px 12px',background:'transparent',border:'1px solid rgba(255,255,255,0.1)',borderRadius:6,color:'#9090b0',cursor:'pointer',fontFamily:'inherit',fontSize:'0.8rem'}}>لغو</button>
              </div>
            </div>
          : <S.Content>{msg.content}</S.Content>;
    }
  };

  return (
    <>
      <S.Row own={isOwn?1:0} onClick={()=>menu&&closeMenu()}>
        {!isOwn && showAvatar && (
          <Avatar name={msg.display_name} src={msg.avatar} size={28} />
        )}
        {!isOwn && !showAvatar && <div style={{width:28,flexShrink:0}} />}

        <S.Bubble own={isOwn?1:0} onContextMenu={handleContextMenu}>
          {showAvatar && !isOwn && <S.SenderName>{msg.display_name}</S.SenderName>}

          {msg.reply_to && !msg.deleted && (
            <S.ReplyBox>
              <S.ReplyName>{msg.reply_sender_name}</S.ReplyName>
              <S.ReplyText>{msg.reply_type==='image'?'📷 عکس':msg.reply_content}</S.ReplyText>
            </S.ReplyBox>
          )}

          {renderContent()}

          {!msg.deleted && (
            <S.Meta>
              {msg.edited ? <span>ویرایش شده</span> : null}
              <span>{formatFullTime(msg.created_at)}</span>
              {isOwn && <span>✓✓</span>}
            </S.Meta>
          )}
        </S.Bubble>
      </S.Row>

      {menu && (
        <>
          <div style={{position:'fixed',inset:0,zIndex:999}} onClick={closeMenu} />
          <S.ContextMenu style={{left:menu.x,top:menu.y,transform:'translate(-50%,-50%)'}}>
            <S.MenuItem onClick={()=>{ onReply(msg); closeMenu(); }}>↩ پاسخ</S.MenuItem>
            <S.MenuItem onClick={handleCopy}>📋 کپی</S.MenuItem>
            {isOwn && !msg.deleted && msg.type==='text' && <S.MenuItem onClick={handleEdit}>✏️ ویرایش</S.MenuItem>}
            {isOwn && !msg.deleted && <S.MenuItem onClick={handleDelete} style={{color:'#f87171'}}>🗑️ حذف</S.MenuItem>}
          </S.ContextMenu>
        </>
      )}

      {lightbox && (
        <div onClick={()=>setLightbox(false)} style={{
          position:'fixed',inset:0,zIndex:2000,background:'rgba(0,0,0,0.9)',
          display:'flex',alignItems:'center',justifyContent:'center',cursor:'zoom-out'
        }}>
          <img src={msg.file_url} alt="" style={{maxWidth:'90vw',maxHeight:'90vh',objectFit:'contain',borderRadius:12}} />
        </div>
      )}
    </>
  );
}
