import React from 'react';

export function Footer() {
  return (
    <footer className="py-12 flex flex-col items-center gap-4 transition-all group">
      <div className="flex flex-col items-center gap-2">
        <span className="text-[10px] tracking-[0.4em] uppercase text-white/40 group-hover:text-white/60 transition-colors">
          DEVELOPED BY
        </span>
        <a 
          href="https://www.easybyzcreator.com" 
          target="_blank" 
          rel="noreferrer"
          className="block"
        >
          <img 
            src="https://i.ibb.co/Xf0T4snH/patitour-2026-01-27-T112542-860.png" 
            alt="Easy Byz Creator" 
            className="h-24 grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500" 
            referrerPolicy="no-referrer"
          />
        </a>
      </div>

    </footer>
  );
}
