import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import api from '../api';
import toast from 'react-hot-toast';
import Avatar from './Avatar';
import CreateChatModal from './CreateChatModal';
import SettingsModal from './SettingsModal';
import { formatTime } from '../utils';
import styled from 'styled-components';

const S = {
  Wrap: styled.div`
    width:320px;min-width:320px;height:100vh;display:flex;flex-direction:column;
    background:#12121a;border-left:1px solid rgba(255,255,255,0.06);
    @media(max-width:768px){width:100%;min-width:100%;}
  `,
  Header: styled.div`
    padding:16px;display:flex;align-items:center;gap:12px;
    border-bottom:1px solid rgba(255,255,255,0.06);
  `,
  AppName: styled.div`
    flex:1;font-size:1.2rem;font-weight:700;
    background:linear-gradient(135deg,#6c63ff,#a78bfa);
    -webkit-background-clip:text;-webkit-text-fill-color:transparent;
  `,
  IconBtn: styled.button`
    width:36px;height:36px;border:none;border-radius:10px;background:rgba(255,255,255,0.05);
    color:#9090b0;cursor:pointer;display:flex;align-items:center;justify-content:center;
    font-size:1.1rem;transition:all 0.2s;
    &:hover{background:rgba(108,99,255,0.15);color:#6c63ff;}
  `,
  SearchWrap: styled.div`padding:10px 16px;`,
  SearchInput: styled.input`
    width:100%;padding:10px 14px;border:1.5px solid transparent;border-radius:12px;
    background:rgba(255,255,255,0.05);color:#e8e8f0;font-family:inherit;font-size:0.9rem;
    outline:none;transition:all 0.2s;
    &:focus{border-color:rgba(108,99,255,0.4);background:rgba(108,99,255,0.05);}
    &::placeholder{color:#5a5a7a;}
  `,
  List: styled.div`flex:1;overflow-y:auto;`,
  ChatItem: styled.div`
    padding:12px 16px;display:flex;align-items:center;gap:12px;cursor:pointer;
    transition:all 0.15s;border-bottom:1px solid rgba(255,255,255,0.03);
    background:${p=>p.active?'rgba(108,99,255,0.12)':'transparent'};
    &:hover{background:${p=>p.active?'rgba(108,99,255,0.12)':'rgba(255,255,255,0.03)'};}
  `,
  ChatInfo: styled.div`flex:1;min-width:0;`,
  ChatName: styled.div`font-size:0.95rem;font-weight:600;color:#e8e8f0;display:flex;align-items:center;gap:6px;`,
  ChatLast: styled.div`font-size:0.8rem;color:#5a5a7a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;`,
  ChatMeta: styled.div`display:flex;flex-direction:column;align-items:flex-end;gap:4px;`,
  ChatTime: styled.div`font-size:0.72rem;color:#5a5a7a;`,
  UnreadBadge: styled.div`
    background:#6c63ff;color:#fff;border-radius:10px;padding:2px 7px;
    font-size:0.72rem;font-weight:700;min-width:20px;text-align:center;
  `,
  TypeBadge: styled.span`
    font-size:0.65rem;padding:1px 6px;border-radius:4px;font-weight:600;
    background:${p=>p.t==='channel'?'rgba(251,191,36,0.15)':'rgba(74,222,128,0.15)'};
    color:${p=>p.t==='channel'?'#fbbf24':'#4ade80'};
  `,
  Empty: styled.div`text-align:center;padding:40px 20px;color:#5a5a7a;font-size:0.9rem;`,
  UserBar: styled.div`
    padding:12px 16px;border-top:1px solid rgba(255,255,255,0.06);
    display:flex;align-items:center;gap:10px;
    background:#0d0d16;
  `,
  UserName: styled.div`flex:1;`,
  UserDisplay: styled.div`font-size:0.9rem;font-weight:600;color:#e8e8f0;`,
  UserSub: styled.div`font-size:0.75rem;color:#5a5a7a;`,
};

export default function Sidebar({ onChatOpen }) {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const { chatId } = useParams();
  const [chats, setChats] = useState([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const loadChats = useCallback(async () => {
    try {
      const data = await api.get('/chats');
      setChats(data);
    } catch {}
  }, []);

  useEffect(() => { loadChats(); }, [loadChats]);

  useEffect(() => {
    if (!socket) return;
    socket.on('message:new', () => loadChats());
    return () => socket.off('message:new');
  }, [socket, loadChats]);

  // Search
  useEffect(() => {
    if (!search.trim() || search.length < 2) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      try {
        const data = await api.get(`/users/search?q=${encodeURIComponent(search)}`);
        setSearchResults(data);
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const openDirect = async (userId) => {
    try {
      const { chatId: cid } = await api.post('/chats/direct', { userId });
      setSearch(''); setSearchResults([]);
      navigate(`/chat/${cid}`);
      onChatOpen?.();
      loadChats();
    } catch(e) { toast.error('خطا'); }
  };

  const displayedChats = chats.filter(c => {
    if (!search) return true;
    const name = c.type === 'direct' ? c.other_user?.display_name : c.name;
    return name?.toLowerCase().includes(search.toLowerCase());
  });

  const getLastMsg = (c) => {
    if (!c.last_message && !c.last_message_type) return 'هنوز پیامی نیست';
    switch(c.last_message_type) {
      case 'image': return '📷 عکس';
      case 'video': return '🎥 ویدیو';
      case 'audio': return '🎵 صدا';
      case 'file': return '📎 فایل';
      default: return c.last_message || '';
    }
  };

  return (
    <>
      <S.Wrap>
        <S.Header>
          <S.AppName>✦ NexChat</S.AppName>
          <S.IconBtn title="جستجوی کانال" onClick={()=>setShowCreate('channel')}>📢</S.IconBtn>
          <S.IconBtn title="گروه جدید" onClick={()=>setShowCreate('group')}>👥</S.IconBtn>
          <S.IconBtn title="تنظیمات" onClick={()=>setShowSettings(true)}>⚙️</S.IconBtn>
        </S.Header>

        <S.SearchWrap>
          <S.SearchInput
            placeholder="جستجوی کاربر یا چت..."
            value={search}
            onChange={e=>setSearch(e.target.value)}
          />
        </S.SearchWrap>

        <S.List>
          {search && searchResults.length > 0 && (
            <>
              <div style={{padding:'6px 16px',fontSize:'0.75rem',color:'#5a5a7a',fontWeight:600}}>کاربران</div>
              {searchResults.map(u => (
                <S.ChatItem key={u.id} onClick={()=>openDirect(u.id)}>
                  <Avatar name={u.display_name} src={u.avatar} size={44} />
                  <S.ChatInfo>
                    <S.ChatName>{u.display_name}</S.ChatName>
                    <S.ChatLast>@{u.username}</S.ChatLast>
                  </S.ChatInfo>
                </S.ChatItem>
              ))}
              <div style={{padding:'6px 16px 0',fontSize:'0.75rem',color:'#5a5a7a',fontWeight:600}}>چت‌ها</div>
            </>
          )}

          {displayedChats.length === 0 && !search && (
            <S.Empty>
              <div style={{fontSize:'2rem',marginBottom:8}}>💬</div>
              <div>هنوز چتی نداری</div>
              <div style={{marginTop:4,fontSize:'0.8rem'}}>با کاربری چت شروع کن یا گروه بساز</div>
            </S.Empty>
          )}

          {displayedChats.map(c => {
            const name = c.type === 'direct' ? c.other_user?.display_name : c.name;
            const avatarSrc = c.type === 'direct' ? c.other_user?.avatar : c.avatar;
            return (
              <S.ChatItem key={c.id} active={chatId===c.id?1:0}
                onClick={()=>{ navigate(`/chat/${c.id}`); onChatOpen?.(); }}>
                <Avatar name={name||'?'} src={avatarSrc} size={44}
                  isGroup={c.type!=='direct'} isChannel={c.type==='channel'} />
                <S.ChatInfo>
                  <S.ChatName>
                    {name}
                    {c.type!=='direct' && <S.TypeBadge t={c.type}>{c.type==='channel'?'کانال':'گروه'}</S.TypeBadge>}
                  </S.ChatName>
                  <S.ChatLast>{getLastMsg(c)}</S.ChatLast>
                </S.ChatInfo>
                <S.ChatMeta>
                  {c.last_message_at && <S.ChatTime>{formatTime(c.last_message_at)}</S.ChatTime>}
                  {c.unread_count > 0 && <S.UnreadBadge>{c.unread_count > 99 ? '99+' : c.unread_count}</S.UnreadBadge>}
                </S.ChatMeta>
              </S.ChatItem>
            );
          })}
        </S.List>

        <S.UserBar>
          <Avatar name={user?.display_name} src={user?.avatar} size={38} />
          <S.UserName>
            <S.UserDisplay>{user?.display_name}</S.UserDisplay>
            <S.UserSub>@{user?.username}</S.UserSub>
          </S.UserName>
          <S.IconBtn onClick={logout} title="خروج" style={{color:'#f87171'}}>⏻</S.IconBtn>
        </S.UserBar>
      </S.Wrap>

      {showCreate && <CreateChatModal type={showCreate} onClose={()=>setShowCreate(false)} onCreated={(id)=>{ navigate(`/chat/${id}`); loadChats(); setShowCreate(false); }} />}
      {showSettings && <SettingsModal onClose={()=>setShowSettings(false)} />}
    </>
  );
}
