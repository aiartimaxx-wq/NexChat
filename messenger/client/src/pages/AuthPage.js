import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import styled, { keyframes } from 'styled-components';

const float = keyframes`0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}`;

const Wrap = styled.div`
  min-height:100vh; display:flex; align-items:center; justify-content:center;
  background:linear-gradient(135deg,#0f0f14 0%,#1a1a2e 50%,#0f0f14 100%);
  position:relative; overflow:hidden;
  &::before{content:'';position:absolute;width:600px;height:600px;background:radial-gradient(circle,rgba(108,99,255,0.1) 0%,transparent 70%);top:-100px;right:-100px;animation:${float} 6s ease infinite;}
  &::after{content:'';position:absolute;width:400px;height:400px;background:radial-gradient(circle,rgba(108,99,255,0.08) 0%,transparent 70%);bottom:-50px;left:-50px;animation:${float} 8s ease infinite reverse;}
`;

const Card = styled.div`
  background:rgba(26,26,37,0.9);
  backdrop-filter:blur(20px);
  border:1px solid rgba(108,99,255,0.2);
  border-radius:24px;
  padding:48px 40px;
  width:100%; max-width:420px;
  position:relative; z-index:1;
  box-shadow:0 30px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05);
  animation:fadeIn 0.5s ease;
`;

const Logo = styled.div`
  text-align:center; margin-bottom:32px;
  h1{font-size:2rem;font-weight:700;background:linear-gradient(135deg,#6c63ff,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:-0.5px;}
  p{color:#9090b0;font-size:0.9rem;margin-top:4px;}
`;

const Tabs = styled.div`
  display:flex;gap:0;margin-bottom:32px;
  background:#0f0f14;border-radius:12px;padding:4px;
`;

const Tab = styled.button`
  flex:1;padding:10px;border:none;border-radius:10px;font-family:inherit;font-size:0.9rem;font-weight:500;cursor:pointer;transition:all 0.2s;
  background:${p=>p.active?'#6c63ff':'transparent'};
  color:${p=>p.active?'#fff':'#9090b0'};
`;

const Input = styled.input`
  width:100%;padding:14px 16px;border:1.5px solid rgba(255,255,255,0.08);border-radius:12px;
  background:rgba(255,255,255,0.04);color:#e8e8f0;font-family:inherit;font-size:0.95rem;
  outline:none;transition:all 0.2s;
  &:focus{border-color:#6c63ff;background:rgba(108,99,255,0.05);}
  &::placeholder{color:#5a5a7a;}
`;

const Label = styled.label`display:block;font-size:0.8rem;color:#9090b0;margin-bottom:6px;font-weight:500;`;

const Field = styled.div`margin-bottom:18px;`;

const Btn = styled.button`
  width:100%;padding:14px;border:none;border-radius:12px;
  background:linear-gradient(135deg,#6c63ff,#a78bfa);
  color:#fff;font-family:inherit;font-size:1rem;font-weight:600;cursor:pointer;
  transition:all 0.2s;margin-top:8px;
  &:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 30px rgba(108,99,255,0.4);}
  &:disabled{opacity:0.6;cursor:not-allowed;}
`;

const Hint = styled.p`font-size:0.78rem;color:#5a5a7a;margin-top:6px;`;

export default function AuthPage() {
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();

  const [form, setForm] = useState({ username:'', display_name:'', password:'' });
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));

  const submit = async () => {
    try {
      setLoading(true);
      if (tab === 'login') {
        await login(form.username, form.password);
        toast.success('خوش اومدی!');
      } else {
        if (!form.display_name.trim()) return toast.error('اسم رو وارد کن');
        await register(form.username, form.display_name, form.password);
        toast.success('حساب ساخته شد!');
      }
    } catch(err) {
      toast.error(err.error || 'خطا در ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Wrap>
      <Card>
        <Logo>
          <h1>✦ NexChat</h1>
          <p>پیام‌رسان امن و سریع</p>
        </Logo>

        <Tabs>
          <Tab active={tab==='login'?1:0} onClick={()=>setTab('login')}>ورود</Tab>
          <Tab active={tab==='register'?1:0} onClick={()=>setTab('register')}>ثبت‌نام</Tab>
        </Tabs>

        {tab==='register' && (
          <Field>
            <Label>نام نمایشی</Label>
            <Input placeholder="مثلاً: علی احمدی" value={form.display_name} onChange={set('display_name')} />
          </Field>
        )}

        <Field>
          <Label>نام کاربری</Label>
          <Input placeholder="username" value={form.username} onChange={set('username')}
            onKeyDown={e=>e.key==='Enter'&&submit()} style={{direction:'ltr',textAlign:'left'}} />
          {tab==='register' && <Hint>فقط حروف انگلیسی، اعداد و _ | ۳ تا ۳۲ کاراکتر</Hint>}
        </Field>

        <Field>
          <Label>رمز عبور</Label>
          <Input type="password" placeholder="••••••••" value={form.password} onChange={set('password')}
            onKeyDown={e=>e.key==='Enter'&&submit()} style={{direction:'ltr',textAlign:'left'}} />
          {tab==='register' && <Hint>حداقل ۶ کاراکتر</Hint>}
        </Field>

        <Btn onClick={submit} disabled={loading}>
          {loading ? '...' : tab==='login' ? 'ورود به NexChat' : 'ساخت حساب'}
        </Btn>
      </Card>
    </Wrap>
  );
}
