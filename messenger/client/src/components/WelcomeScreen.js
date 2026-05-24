import React from 'react';

export default function WelcomeScreen() {
  return (
    <div style={{
      flex:1, display:'flex', alignItems:'center', justifyContent:'center',
      background:'#0f0f14', flexDirection:'column', gap:16
    }}>
      <div style={{
        width:80, height:80, borderRadius:'50%',
        background:'linear-gradient(135deg,rgba(108,99,255,0.2),rgba(167,139,250,0.1))',
        display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2rem',
        border:'2px solid rgba(108,99,255,0.2)'
      }}>✦</div>
      <div style={{textAlign:'center'}}>
        <div style={{fontSize:'1.3rem',fontWeight:700,color:'#e8e8f0',marginBottom:6}}>NexChat</div>
        <div style={{color:'#5a5a7a',fontSize:'0.9rem'}}>یک مکالمه را از سایدبار انتخاب کن</div>
      </div>
    </div>
  );
}
