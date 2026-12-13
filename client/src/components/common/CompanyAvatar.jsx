import React, { useState } from 'react';

export const CompanyAvatar = ({ src, name = 'C', size = 'md' }) => {
  const [failed, setFailed] = useState(false);

  const sizeClasses = {
    sm: 'w-9 h-9 text-xs rounded-lg',
    md: 'w-11 h-11 text-sm rounded-xl',
    lg: 'w-12 h-12 text-lg rounded-xl'
  };

  const initial = (name || 'C').trim().charAt(0).toUpperCase();

  return (
    <div
      className={`${
        sizeClasses[size] || sizeClasses.md
      } bg-gradient-to-tr from-slate-100 to-indigo-50 border border-slate-200 flex items-center justify-center font-bold text-slate-700 overflow-hidden shrink-0`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </div>
  );
};
