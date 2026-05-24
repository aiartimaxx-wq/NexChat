import React, { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import Avatar from './Avatar';
import styled from 'styled-components';

const Overlay = styled.div`position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:500;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);`;
const Modal = styled.div`background:#1a1a25;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:28px;width:100%;max-width:460px;max-height:80vh;overflow-y:auto;animation:bounceIn 0.25s ease;`;
const Title = styled.div`font-size:1.2rem;font-weight:700;margin-bottom:24px;color:#e8e8f0;`;
const Input = styled.input`width:100%;padding:12px 14px;border:1.5px solid rgba(255,255,255,0.08);border-radius:12px;background:rgba(255,255,255,0.04);color:#e8e8f0;font-family:inherit;font-size:0.9rem;outline:none;transition:all 0.2s;&:focus{border-color:#6c63ff;}&::placeholder{color:#5a5a7a;}`;
const Label = styled.div`font-size:0.8rem;color:#9090b0;margin-bottom:6px;font-weight:500;`;
const Field = styled.div`margin-bottom:16px;`;
const Btn = styled.button`padding:12px 24px;border:none;border-radius:12px;font-family:inherit;font-size:0.9rem;font-weight:600;cursor:pointer;transition:all 0.2s;`;

export default function CreateChatModal({ type, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [description, setDescription] = useState('');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [joinUsername, setJoinUsername] = useState('');

  const isChannel = type === 'channel';

  useEffect(() => {
    if (!search.trim() || search.length < 2) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      const data = await api.get(`/users/search?q=${encodeURIComponent(search)}`);
      setSearchResults(data);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const toggleUser = (u) => {
    setSelected(prev => prev.find(x=>x.id===u.id) ? prev.filter(x=>x.id!==u.id) : [...prev, u]);
  };

  const submit = async () => {
    if (!name.trim() && !joinUsername.trim()) return toast.error('نام رو وارد کن');
    setLoading(true);
    try {
      if (type === 'join') {
        const { chatId } = await api.post(`/chats/join/${joinUsername}`);
        toast.success('به کانال پیوستی!');
        onCreated(chatId);
      } else if (isChannel) {
        const { chatId } = await api.post('/chats/channel', { name, username: username || undefined, description });
        toast.success('کانال ساخته شد!');
        onCreated(chatId);
      } else {
        const { chatId } = await api.post('/chats/group', { name, description, memberIds: selected.map(u=>u.id) });
        toast.success('گروه ساخته شد!');
        onCreated(chatId);
      }
    } catch(e) {
      toast.error(e.error || 'خطا');
    }
    setLoading(false);
  };

  return (
    <Overlay onClick={onClose}>
      <Modal onClick={e=>e.stopPropagation()}>
        <Title>
          {type==='channel' ? '📢 کانال جدید' : type==='group' ? '👥 گروه جدید' : '🔍 پیوستن به کانال'}
        </Title>

        {type === 'join' ? (
          <Field>
            <Label>نام کاربری کانال</Label>
            <Input placeholder="@channel_username" value={joinUsername} onChange={e=>setJoinUsername(e.target.value.replace('@',''))}
              style={{direction:'ltr',textAlign:'left'}} />
          </Field>
        ) : (
          <>
            <Field>
              <Label>{isChannel?'نام کانال':'نام گروه'}</Label>
              <Input placeholder={isChannel?'مثلاً: اخبار روز':'مثلاً: دوستان'} value={name} onChange={e=>setName(e.target.value)} />
            </Field>

            {isChannel && (
              <Field>
                <Label>نام کاربری (اختیاری)</Label>
                <Input placeholder="channel_username" value={username} onChange={e=>setUsername(e.target.value)}
                  style={{direction:'ltr',textAlign:'left'}} />
              </Field>
            )}

            <Field>
              <Label>توضیحات (اختیاری)</Label>
              <Input placeholder="..." value={description} onChange={e=>setDescription(e.target.value)} />
            </Field>

            {!isChannel && (
              <>
                <Field>
                  <Label>اضافه کردن اعضا</Label>
                  <Input placeholder="جستجوی کاربر..." value={search} onChange={e=>setSearch(e.target.value)} />
                </Field>
                {searchResults.map(u => (
                  <div key={u.id} onClick={()=>toggleUser(u)} style={{
                    display:'flex',alignItems:'center',gap:10,padding:'8px 12px',borderRadius:10,cursor:'pointer',
                    background:selected.find(x=>x.id===u.id)?'rgba(108,99,255,0.15)':'rgba(255,255,255,0.03)',
                    marginBottom:4,transition:'all 0.15s'
                  }}>
                    <Avatar name={u.display_name} src={u.avatar} size={36} />
                    <div style={{flex:1}}>
                      <div style={{fontSize:'0.9rem',color:'#e8e8f0'}}>{u.display_name}</div>
                      <div style={{fontSize:'0.75rem',color:'#5a5a7a'}}>@{u.username}</div>
                    </div>
                    {selected.find(x=>x.id===u.id) && <span style={{color:'#6c63ff'}}>✓</span>}
                  </div>
                ))}
                {selected.length>0 && (
                  <div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:8,marginBottom:8}}>
                    {selected.map(u=>(
                      <div key={u.id} style={{display:'flex',alignItems:'center',gap:4,padding:'3px 10px',background:'rgba(108,99,255,0.2)',borderRadius:20,fontSize:'0.8rem',color:'#a78bfa'}}>
                        {u.display_name}
                        <span onClick={()=>toggleUser(u)} style={{cursor:'pointer',marginRight:2}}>✕</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        <div style={{display:'flex',gap:10,marginTop:8}}>
          <Btn onClick={onClose} style={{background:'rgba(255,255,255,0.05)',color:'#9090b0',flex:1}}>لغو</Btn>
          <Btn onClick={submit} disabled={loading} style={{background:'linear-gradient(135deg,#6c63ff,#a78bfa)',color:'#fff',flex:1}}>
            {loading?'...':type==='join'?'پیوستن':'ساخت'}
          </Btn>
        </div>
      </Modal>
    </Overlay>
  );
}
