import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import api from '../api';
import toast from 'react-hot-toast';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';
import FileUploadPreview from './FileUploadPreview';
import ChatInfoModal from './ChatInfoModal';
import { formatDate, formatFullTime } from '../utils';
import styled from 'styled-components';

const S = {
  Wrap: styled.div`flex:1;display:flex;flex-direction:column;height:100vh;background:#0f0f14;`,
  Header: styled.div`
    padding:12px 16px;display:flex;align-items:center;gap:12px;
    background:#12121a;border-bottom:1px solid rgba(255,255,255,0.06);
    min-height:62px;
  `,
  HeaderInfo: styled.div`flex:1;cursor:pointer;`,
  HeaderName: styled.div`font-size:1rem;font-weight:600;color:#e8e8f0;`,
  HeaderSub: styled.div`font-size:0.75rem;color:#5a5a7a;`,
  IconBtn: styled.button`
    width:36px;height:36px;border:none;border-radius:10px;background:transparent;
    color:#9090b0;cursor:pointer;display:flex;align-items:center;justify-content:center;
    font-size:1.1rem;transition:all 0.2s;
    &:hover{background:rgba(255,255,255,0.05);color:#e8e8f0;}
  `,
  Messages: styled.div`
    flex:1;overflow-y:auto;padding:16px;
    display:flex;flex-direction:column;gap:2px;
  `,
  DateSep: styled.div`
    text-align:center;margin:12px 0;
    span{background:#1a1a25;color:#5a5a7a;font-size:0.75rem;padding:4px 12px;border-radius:20px;}
  `,
  TypingIndicator: styled.div`
    padding:6px 16px;color:#9090b0;font-size:0.8rem;
    min-height:28px;transition:opacity 0.2s;
  `,
  InputArea: styled.div`
    padding:12px 16px;background:#12121a;border-top:1px solid rgba(255,255,255,0.06);
  `,
  ReplyBar: styled.div`
    padding:8px 12px;background:rgba(108,99,255,0.1);border-radius:10px 10px 0 0;
    border-right:3px solid #6c63ff;margin-bottom:8px;
    display:flex;align-items:center;justify-content:space-between;
  `,
  InputRow: styled.div`display:flex;align-items:flex-end;gap:10px;`,
  TextInput: styled.textarea`
    flex:1;padding:12px 14px;border:1.5px solid rgba(255,255,255,0.08);border-radius:14px;
    background:rgba(255,255,255,0.05);color:#e8e8f0;font-family:inherit;font-size:0.95rem;
    outline:none;resize:none;max-height:120px;min-height:44px;line-height:1.5;
    transition:all 0.2s;
    &:focus{border-color:rgba(108,99,255,0.4);background:rgba(108,99,255,0.05);}
    &::placeholder{color:#5a5a7a;}
  `,
  SendBtn: styled.button`
    width:44px;height:44px;border:none;border-radius:14px;
    background:linear-gradient(135deg,#6c63ff,#a78bfa);
    color:#fff;font-size:1.1rem;cursor:pointer;display:flex;align-items:center;
    justify-content:center;transition:all 0.2s;flex-shrink:0;
    &:hover:not(:disabled){transform:scale(1.05);box-shadow:0 4px 20px rgba(108,99,255,0.4);}
    &:disabled{opacity:0.5;cursor:not-allowed;}
  `,
  FileBtn: styled.button`
    width:44px;height:44px;border:none;border-radius:14px;background:rgba(255,255,255,0.05);
    color:#9090b0;font-size:1.1rem;cursor:pointer;display:flex;align-items:center;
    justify-content:center;transition:all 0.2s;flex-shrink:0;
    &:hover{background:rgba(108,99,255,0.15);color:#6c63ff;}
  `,
};

export default function ChatWindow({ isMobile, onBack }) {
  const { chatId } = useParams();
  const { user } = useAuth();
  const { socket, isOnline } = useSocket();
  const navigate = useNavigate();
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [typing, setTyping] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeout = useRef(null);

  const scrollToBottom = useCallback((smooth = false) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // Load chat info
  useEffect(() => {
    if (!chatId) return;
    setLoading(true);
    setMessages([]);
    api.get(`/chats/${chatId}`)
      .then(setChat)
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [chatId]);

  // Load messages
  useEffect(() => {
    if (!chatId) return;
    api.get(`/messages/${chatId}`)
      .then(data => { setMessages(data); setTimeout(() => scrollToBottom(), 50); })
      .catch(() => {});
    // Mark as read
    api.post(`/messages/${chatId}/read`).catch(() => {});
  }, [chatId]);

  // Socket events
  useEffect(() => {
    if (!socket || !chatId) return;
    socket.emit('join:chat', chatId);

    socket.on('message:new', (msg) => {
      if (msg.chat_id !== chatId) return;
      setMessages(prev => {
        if (prev.find(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      setTimeout(() => scrollToBottom(true), 50);
      // Mark as read
      if (msg.sender_id !== user.id) api.post(`/messages/${chatId}/read`).catch(() => {});
    });

    socket.on('message:edited', ({ messageId, content }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content, edited: 1 } : m));
    });

    socket.on('message:deleted', ({ messageId }) => {
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, deleted: 1, content: '' } : m));
    });

    socket.on('typing:start', ({ userId }) => {
      if (userId === user.id) return;
      setTyping(prev => prev.includes(userId) ? prev : [...prev, userId]);
    });

    socket.on('typing:stop', ({ userId }) => {
      setTyping(prev => prev.filter(u => u !== userId));
    });

    return () => {
      socket.emit('leave:chat', chatId);
      socket.off('message:new');
      socket.off('message:edited');
      socket.off('message:deleted');
      socket.off('typing:start');
      socket.off('typing:stop');
    };
  }, [socket, chatId, user.id]);

  const handleTyping = () => {
    socket?.emit('typing:start', { chatId, userId: user.id });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket?.emit('typing:stop', { chatId, userId: user.id });
    }, 1500);
  };

  const sendMessage = async () => {
    if (!input.trim() && !pendingFile) return;
    if (pendingFile) { await sendFile(); return; }

    const content = input.trim();
    setInput('');
    setReplyTo(null);
    try {
      await api.post(`/messages/${chatId}`, { content, type: 'text', reply_to: replyTo?.id });
    } catch { toast.error('خطا در ارسال پیام'); }
  };

  const sendFile = async () => {
    if (!pendingFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', pendingFile.file);
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      }).then(r => r.json());

      await api.post(`/messages/${chatId}`, {
        content: input.trim() || pendingFile.file.name,
        type: uploadRes.type,
        file_url: uploadRes.url,
        file_name: uploadRes.name,
        file_size: uploadRes.size,
        reply_to: replyTo?.id
      });
      setPendingFile(null);
      setInput('');
      setReplyTo(null);
    } catch { toast.error('خطا در آپلود فایل'); }
    setUploading(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast.error('حداکثر حجم ۵۰MB'); return; }
    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'file';
    setPendingFile({ file, url, type });
    e.target.value = '';
  };

  const getChatName = () => {
    if (!chat) return '...';
    if (chat.type === 'direct') return chat.members?.find(m => m.id !== user.id)?.display_name || '?';
    return chat.name;
  };

  const getSubtitle = () => {
    if (!chat) return '';
    if (chat.type === 'direct') {
      const other = chat.members?.find(m => m.id !== user.id);
      if (!other) return '';
      return isOnline(other.id) ? 'آنلاین' : 'آفلاین';
    }
    const count = chat.members?.length || 0;
    return `${count} ${chat.type === 'channel' ? 'عضو' : 'نفر'}`;
  };

  const isOnlineStatus = () => {
    if (chat?.type !== 'direct') return false;
    const other = chat.members?.find(m => m.id !== user.id);
    return other && isOnline(other.id);
  };

  // Group messages by date
  const groupedMessages = [];
  let lastDate = null;
  messages.forEach(msg => {
    const date = formatDate(msg.created_at);
    if (date !== lastDate) { groupedMessages.push({ type: 'date', date }); lastDate = date; }
    groupedMessages.push({ type: 'msg', msg });
  });

  // Can post check
  const canPost = chat && (chat.type !== 'channel' || chat.my_role !== 'member');

  return (
    <S.Wrap>
      <S.Header>
        {isMobile && (
          <S.IconBtn onClick={onBack}>←</S.IconBtn>
        )}
        <Avatar
          name={getChatName()}
          src={chat?.type==='direct' ? chat.members?.find(m=>m.id!==user.id)?.avatar : chat?.avatar}
          size={42}
          isGroup={chat?.type==='group'}
          isChannel={chat?.type==='channel'}
        />
        <S.HeaderInfo onClick={()=>setShowInfo(true)}>
          <S.HeaderName>{getChatName()}</S.HeaderName>
          <S.HeaderSub style={{color:isOnlineStatus()?'#4ade80':'#5a5a7a'}}>
            {typing.length > 0 ? 'در حال تایپ...' : getSubtitle()}
          </S.HeaderSub>
        </S.HeaderInfo>
        <S.IconBtn onClick={()=>setShowInfo(true)} title="اطلاعات">ℹ</S.IconBtn>
      </S.Header>

      <S.Messages>
        {groupedMessages.map((item, i) => (
          item.type === 'date'
            ? <S.DateSep key={`date-${i}`}><span>{item.date}</span></S.DateSep>
            : <MessageBubble
                key={item.msg.id}
                message={item.msg}
                isOwn={item.msg.sender_id === user.id}
                showAvatar={chat?.type !== 'direct'}
                onReply={(msg) => { setReplyTo(msg); inputRef.current?.focus(); }}
              />
        ))}
        <div ref={messagesEndRef} />
      </S.Messages>

      {typing.length > 0 && (
        <S.TypingIndicator>
          <span style={{animation:'pulse 1s infinite'}}>● ● ●</span> در حال تایپ...
        </S.TypingIndicator>
      )}

      {canPost && (
        <S.InputArea>
          {replyTo && (
            <S.ReplyBar>
              <div>
                <div style={{fontSize:'0.75rem',color:'#6c63ff',fontWeight:600}}>پاسخ به {replyTo.display_name}</div>
                <div style={{fontSize:'0.8rem',color:'#9090b0',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'250px'}}>
                  {replyTo.content}
                </div>
              </div>
              <S.IconBtn onClick={()=>setReplyTo(null)}>✕</S.IconBtn>
            </S.ReplyBar>
          )}

          {pendingFile && (
            <FileUploadPreview file={pendingFile} onRemove={()=>setPendingFile(null)} />
          )}

          <S.InputRow>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{display:'none'}}
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt,.zip" />
            <S.FileBtn onClick={()=>fileInputRef.current?.click()} title="پیوست فایل">📎</S.FileBtn>
            <S.TextInput
              ref={inputRef}
              placeholder={pendingFile ? 'توضیح (اختیاری)...' : 'پیامی بنویس...'}
              value={input}
              onChange={e=>{ setInput(e.target.value); handleTyping(); }}
              onKeyDown={e=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); sendMessage(); } }}
              rows={1}
              style={{height:'auto'}}
              onInput={e=>{ e.target.style.height='auto'; e.target.style.height=Math.min(e.target.scrollHeight,120)+'px'; }}
            />
            <S.SendBtn onClick={sendMessage} disabled={(!input.trim() && !pendingFile) || uploading}>
              {uploading ? <div style={{width:18,height:18,border:'2px solid #fff',borderTopColor:'transparent',borderRadius:'50%',animation:'spin 0.8s linear infinite'}} /> : '➤'}
            </S.SendBtn>
          </S.InputRow>
        </S.InputArea>
      )}

      {!canPost && chat && (
        <div style={{padding:'12px',textAlign:'center',color:'#5a5a7a',fontSize:'0.85rem',background:'#12121a',borderTop:'1px solid rgba(255,255,255,0.06)'}}>
          فقط ادمین‌ها می‌توانند در این کانال پیام بفرستند
        </div>
      )}

      {showInfo && chat && <ChatInfoModal chat={chat} currentUser={user} onClose={()=>setShowInfo(false)} onUpdate={setChat} />}
    </S.Wrap>
  );
}
