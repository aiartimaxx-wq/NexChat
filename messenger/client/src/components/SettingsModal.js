import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../api';
import toast from 'react-hot-toast';
import Avatar from './Avatar';
import styled from 'styled-components';

const Overlay = styled.div`position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:500;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);`;
const Modal = styled.div`background:#1a1a25;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:28px;width:100%;max-width:420px;animation:bounceIn 0.25s ease;`;
const Input = styled.input`width:100%;padding:12px 14px;border:1.5px solid rgba(255,255,255,0.08);border-radius:12px;background:rgba(255,255,255,0.04);color:#e8e8f0;font-family:inherit;font-size:0.9rem;outline:none;transition:all 0.2s;&:focus{border-color:#6c63ff;}&::placeholder{color:#5a5a7a;}`;
const Label = styled.div`font-size:0.8rem;color:#9090b0;margin-bottom:6px;font-weight:500;`;
const Field = styled.div`margin-bottom:16px;`;
const Btn = styled.button`padding:12px 24px;border:none;border-radius:12px;font-family:inherit;font-size:0.9rem;font-weight:600;cursor:pointer;transition:all 0.2s;`;

export default function SettingsModal({ onClose }) {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user.display_name);
  const [bio, setBio] = useState(user.bio || '');
  const [loading, setLoading] = useState(false);

  const save = async () => {
    if (!name.trim()) return toast.error('اسم رو وارد کن');
    setLoading(true);
    try {
      const updated = await api.put('/users/me', { display_name: name, bio });
      updateUser(updated);
      toast.success('پروفایل بروز شد!');
      onClose();
    } catch { toast.error('خطا'); }
    setLoading(false);
  };

  return (
    <Overlay onClick={onClose}>
      <Modal onClick={e=>e.stopPropagation()}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24}}>
          <div style={{fontSize:'1.1rem',fontWeight:700,color:'#e8e8f0'}}>⚙️ تنظیمات پروفایل</div>
          <button onClick={onClose} style={{background:'transparent',border:'none',color:'#9090b0',cursor:'pointer',fontSize:'1.2rem'}}>✕</button>
        </div>

        <div style={{textAlign:'center',marginBottom:24}}>
          <Avatar name={user.display_name} src={user.avatar} size={72} style={{margin:'0 auto'}} />
          <div style={{fontSize:'0.8rem',color:'#5a5a7a',marginTop:8}}>@{user.username}</div>
        </div>

        <Field>
          <Label>نام نمایشی</Label>
          <Input value={name} onChange={e=>setName(e.target.value)} placeholder="نام شما" />
        </Field>

        <Field>
          <Label>بیوگرافی</Label>
          <Input value={bio} onChange={e=>setBio(e.target.value)} placeholder="درباره خودت بنویس..." />
        </Field>

        <div style={{background:'rgba(255,255,255,0.03)',borderRadius:12,padding:'12px 14px',marginBottom:20}}>
          <div style={{fontSize:'0.8rem',color:'#5a5a7a',marginBottom:4}}>نام کاربری</div>
          <div style={{color:'#9090b0',direction:'ltr',textAlign:'left'}}>@{user.username}</div>
          <div style={{fontSize:'0.75rem',color:'#3a3a5a',marginTop:4}}>نام کاربری قابل تغییر نیست</div>
        </div>

        <div style={{display:'flex',gap:10}}>
          <Btn onClick={onClose} style={{background:'rgba(255,255,255,0.05)',color:'#9090b0',flex:1}}>لغو</Btn>
          <Btn onClick={save} disabled={loading} style={{background:'linear-gradient(135deg,#6c63ff,#a78bfa)',color:'#fff',flex:1}}>
            {loading?'...':'ذخیره'}
          </Btn>
        </div>
      </Modal>
    </Overlay>
  );
}
