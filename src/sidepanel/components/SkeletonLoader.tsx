import React from 'react';

const SkeletonLoader: React.FC = () => {
  return (
    <div style={{ padding: '20px', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      {/* Header Skeleton */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <div className="skeleton" style={{ width: '160px', height: '36px', marginBottom: '12px' }} />
          <div className="skeleton" style={{ width: '80px', height: '28px', borderRadius: '14px' }} />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <div className="skeleton" style={{ width: '40px', height: '40px', borderRadius: '10px' }} />
          <div className="skeleton" style={{ width: '40px', height: '40px', borderRadius: '10px' }} />
          <div className="skeleton" style={{ width: '40px', height: '40px', borderRadius: '10px' }} />
        </div>
      </div>

      {/* Action Bar Skeleton */}
      <div 
        className="skeleton" 
        style={{ 
          height: '72px', 
          borderRadius: '14px', 
          marginBottom: '24px',
        }} 
      />

      {/* Section Header Skeleton */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <div className="skeleton" style={{ width: '32px', height: '32px', borderRadius: '8px' }} />
        <div className="skeleton" style={{ width: '180px', height: '24px' }} />
      </div>

      {/* Step Cards Skeleton */}
      {[1, 2, 3].map((i) => (
        <div 
          key={i}
          className="skeleton" 
          style={{ 
            height: '120px', 
            borderRadius: '16px', 
            marginBottom: '12px',
            animationDelay: `${i * 100}ms`,
          }} 
        />
      ))}
    </div>
  );
};

export default SkeletonLoader;
