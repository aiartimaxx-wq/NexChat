import React from 'react';

const colors = ['#6c63ff','#ec4899','#f59e0b','#10b981','#3b82f6','#8b5cf6','#ef4444','#14b8a6'];

function getColor(name) {
  let hash = 0;
  for (let i = 0; i < (name||'').length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return parts[0][0] + parts[1][0];
  return name.slice(0, 2).toUpperCase();
}

export default function Avatar({ name, src, size = 40, isGroup, isChannel, style }) {
  const color = getColor(name);
  const icon = isChannel ? '📢' : isGroup ? '👥' : null;

  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: src ? 'transparent' : color,
      fontSize: size * 0.38, fontWeight: 700, color: '#fff',
      position: 'relative', ...style
    }}>
      {src
        ? <img src={src} alt={name} style={{ width:'100%', height:'100%', objectFit:'cover' }} onError={e=>e.target.style.display='none'} />
        : icon
          ? <span style={{ fontSize: size * 0.45 }}>{icon}</span>
          : getInitials(name)
      }
    </div>
  );
}
