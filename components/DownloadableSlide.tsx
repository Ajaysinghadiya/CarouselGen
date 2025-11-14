import React from 'react';
import { Slide } from '../types';

interface DownloadableSlideProps {
  slide: Slide;
}

const DownloadableSlide = React.forwardRef<HTMLDivElement, DownloadableSlideProps>(({ slide }, ref) => {
  const containerStyle: React.CSSProperties = {
    width: '1080px',
    height: '1350px',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    backgroundColor: '#ffffff',
    backgroundImage: slide.backgroundImage ? `url(${slide.backgroundImage})` : 'none',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    boxSizing: 'border-box',
  };

  const overlayStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  };

  const contentWrapperStyle: React.CSSProperties = {
    position: 'relative',
    zIndex: 2,
    color: '#1f2937',
    padding: '80px',
    boxSizing: 'border-box',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  };

  const mainContentStyle: React.CSSProperties = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  };

  const headlineStyle: React.CSSProperties = {
    fontFamily: "'Poppins', sans-serif",
    fontSize: `${slide.export_metadata?.recommended_headline_font_size_px || 80}px`,
    fontWeight: 800,
    lineHeight: 1.2,
    marginBottom: '40px',
    textAlign: 'left',
    color: '#111827',
    textShadow: '0px 4px 12px rgba(0, 0, 0, 0.25)',
  };
  
  const bodyStyle: React.CSSProperties = {
    fontFamily: "'Inter', sans-serif",
    fontSize: `${slide.export_metadata?.recommended_body_font_size_px || 40}px`,
    lineHeight: 1.6,
    textAlign: 'left',
    maxWidth: '95%',
    color: '#374151',
    textShadow: '0px 2px 8px rgba(0, 0, 0, 0.25)',
  };

  const footerStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 'auto',
  };

  const copyrightStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    fontFamily: "'Inter', sans-serif",
    fontSize: '28px',
    color: 'rgba(0, 0, 0, 0.6)',
    fontWeight: 500,
  };
  
  const positionStyle: React.CSSProperties = {
    fontFamily: "'Poppins', sans-serif",
    color: 'rgba(0, 0, 0, 0.6)',
    fontSize: '48px',
    fontWeight: '600',
  };

  return (
    <div ref={ref} id={`slide-for-download-${slide.id}`} style={containerStyle}>
      <div style={overlayStyle}></div>
      <div style={contentWrapperStyle}>
        <div style={mainContentStyle}>
          <h1 style={headlineStyle}>{slide.headline}</h1>
          <p style={bodyStyle}>{slide.body}</p>
        </div>
        <div style={footerStyle}>
          <div style={copyrightStyle}>
            <svg xmlns="http://www.w3.org/2000/svg" style={{width: '32px', height: '32px', marginRight: '12px', stroke: 'rgba(0, 0, 0, 0.6)', strokeWidth: '2.5'}} fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>Ajay Singhadiya</span>
          </div>
          <span style={positionStyle}>{slide.position_label}</span>
        </div>
      </div>
    </div>
  );
});

export default DownloadableSlide;