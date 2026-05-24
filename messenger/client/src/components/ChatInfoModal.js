import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import api from '../api';
import toast from 'react-hot-toast';
import styled from 'styled-components';

const Overlay = styled.div`position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:500;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);`;
const Modal = styled.div`background:#1a1a25;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:0;width:100%;max-width:400px;max-height:85vh;overflow-y:auto;animation:bounceIn 0.25s ease;`;
const Header = styled.div`padding:24px;text-align:center;background:linear-gradient(180deg,rgba(108,99,255,0.1),transparent);`;
const Name = styled.div`font-size:1.2rem;font-weight:700;color:#e8e8f0;margin-top:12px;`;
const Sub = styled.div`font-size:0.85rem;color:#5a5a7a;margin-top:4px;`;
const Section = styled.div`padding:16px 20px;border-top:1px solid rgba(255,255,255,0.06);`;
const SectionTitle = styled.div`font-size:0.75rem;font-weight:700;color:#5a5a7a;text-transform:uppercase;letter-spacing:1px;margin-bottom:12px;`;
const MemberRow = styled.div`display:flex;align-items:center;gap:10px;padding:6px 0;`;
const ActionBtn = styled.button`width:100%;padding:12px;border:none;border-radius:12px;font-family:inherit;font-size:0.9rem;cursor:pointer;transition:all 0.2s;margin-bottom:8px;`;

export default function ChatInfoModal({ chat, currentUser, onClose, onUpdate }) {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(chat.name || '');
  const [editDesc, setEditDesc] = useState(chat.description || '');

  const isOwnerOrAdmin = chat.my_role === 'owner' || chat.my_role === 'admin';

  const leaveChat = async () => {
    if (!window.confirm('آیا می‌خواهید این چت را ترک کنید؟')) return;
    try {
      await api.delete(`/chats/${chat.id}/leave`);
      toast.success('از چت خارج شدی');
      onClose();
      navigate('/');
    } catch { toast.error('خطا'); }
  };

  const saveEdit = async () => {
    try {
      await api.put(`/chats/${chat.id}`, { name: editName, description: editDesc });
      onUpdate({ ...chat, name: editName, description: editDesc });
      setEditing(false);
      toast.success('تغییرات ذخیره شد');
    } catch { toast.error('خطا'); }
  };

  const isGroup = chat.type === 'group' || chat.type === 'channel';
  const otherUser = chat.type === 'direct' ? chat.members?.find(m => m.id !== currentUser.id) : null;

  return (
    <Overlay onClick={onClose}>
      <Modal onClick={e=>e.stopPropagation()}>
        <Header>
          <button onClick={onClose} style={{position:'absolute',top:12,left:12,background:'transparent',border:'none',color:'#9090b0',cursor:'pointer',fontSize:'1.2rem'}}>✕</button>
          {chat.type==='direct'
            ? <Avatar name={otherUser?.display_name} src={otherUser?.avatar} size={72} style={{margin:'0 auto'}} />
            : <Avatar name={chat.name} src={chat.avatar} size={72} isGroup={chat.type==='group'} isChannel={chat.type==='channel'} style={{margin:'0 auto'}} />
          }
          {editing ? (
            <div style={{marginTop:12}}>
              <input value={editName} onChange={e=>setEditName(e.target.value)}
                style={{width:'100%',background:'rgba(0,0,0,0.3)',border:'1px solid #6c63ff',borderRadius:8,color:'#e8e8f0',fontFamily:'inherit',padding:'8px',textAlign:'center',fontSize:'1rem',marginBottom:8}} />
              <textarea value={editDesc} onChange={e=>setEditDesc(e.target.value)} placeholder="توضیحات..."
                style={{width:'100%',background:'rgba(0,0,0,0.3)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:8,color:'#9090b0',fontFamily:'inherit',padding:'8px',textAlign:'center',fontSize:'0.85rem',resize:'none',rows:2}} />
              <div style={{display:'flex',gap:8,marginTop:8}}>
                <button onClick={saveEdit} style={{flex:1,padding:'8px',background:'#6c63ff',border:'none',borderRadius:8,color:'#fff',cursor:'pointer',fontFamily:'inherit'}}>ذخیره</button>
                <button onClick={()=>setEditing(false)} style={{flex:1,padding:'8px',background:'transparent',border:'1px solid rgba(255,255,255,0.1)',borderRadius:8,color:'#9090b0',cursor:'pointer',fontFamily:'inherit'}}>لغو</button>
              </div>
            </div>
          ) : (
            <>
              <Name>{chat.type==='direct'?otherUser?.display_name:chat.name}</Name>
              {chat.type==='direct' && <Sub>@{otherUser?.username}</Sub>}
              {isGroup && chat.username && <Sub>@{chat.username}</Sub>}
              {isGroup && chat.description && <Sub style={{marginTop:8,color:'#9090b0'}}>{chat.description}</Sub>}
            </>
          )}
        </Header>

        {isGroup && (
          <Section>
            <SectionTitle>اعضا ({chat.members?.length})</SectionTitle>
            {chat.members?.map(m => (
              <MemberRow key={m.id}>
                <Avatar name={m.display_name} src={m.avatar} size={36} />
                <div style={{flex:1}}>
                  <div style={{fontSize:'0.9rem',color:'#e8e8f0'}}>{m.display_name}</div>
                  <div style={{fontSize:'0.75rem',color:'#5a5a7a'}}>@{m.username}</div>
                </div>
                {m.role!=='member' && (
                  <span style={{fontSize:'0.7rem',padding:'2px 8px',borderRadius:6,background:'rgba(108,99,255,0.15)',color:'#6c63ff',fontWeight:600}}>
                    {m.role==='owner'?'مالک':'ادمین'}
                  </span>
                )}
              </MemberRow>
            ))}
          </Section>
        )}

        <Section>
          {isGroup && isOwnerOrAdmin && !editing && (
            <ActionBtn onClick={()=>setEditing(true)} style={{background:'rgba(108,99,255,0.12)',color:'#a78bfa'}}>
              ✏️ ویرایش اطلاعات
            </ActionBtn>
          )}
          {isGroup && (
            <ActionBtn onClick={leaveChat} style={{background:'rgba(248,113,113,0.1)',color:'#f87171'}}>
              🚪 ترک {chat.type==='channel'?'کانال':'گروه'}
            </ActionBtn>
          )}
        </Section>
      </Modal>
    </Overlay>
  );
}
