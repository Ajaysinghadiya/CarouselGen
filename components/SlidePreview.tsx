import React from 'react';
import { Slide } from '../types';

interface SlidePreviewProps {
  slide: Slide;
  onEdit?: (slide: Slide) => void;
  onSelectVariant?: (slideId: number, newContent: { headline: string; body: string }) => void;
  variantOf?: number;
  variant?: { variant_label: string; headline: string; body: string; notes: string };
}

const IconPencil: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.536L16.732 3.732z" />
    </svg>
);

const IconUser: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);
  

const SlidePreview: React.FC<SlidePreviewProps> = ({ slide, onEdit, onSelectVariant, variantOf, variant }) => {
  const displaySlide = variant ? { ...slide, headline: variant.headline, body: variant.body } : slide;

  return (
    <div 
      className="p-8 rounded-xl shadow-lg h-full relative bg-cover bg-center flex flex-col transition-all duration-300 ease-in-out hover:shadow-2xl hover:-translate-y-2 hover:shadow-blue-500/20 border border-gray-200 bg-white"
      style={{ backgroundImage: `linear-gradient(rgba(255,255,255,0.7), rgba(255,255,255,0.7)), ${displaySlide.backgroundImage ? `url(${displaySlide.backgroundImage})` : 'none'}` }}
    >
      <div className="relative z-10 flex flex-col justify-between h-full text-gray-800 flex-grow">
        {/* Main Content Area */}
        <div className="flex-grow">
          <div className="flex justify-end items-center mb-6">
            {!variant && <span className="text-sm font-bold text-gray-700 bg-gray-100 px-3 py-1.5 rounded-full">{displaySlide.viral_score}</span>}
          </div>
          <h3
            className="text-4xl font-poppins font-bold mb-4 leading-tight text-gray-900 [text-shadow:0_2px_8px_rgba(0,0,0,0.2)]"
          >
            {displaySlide.headline}
          </h3>
          <p
            className="text-lg text-gray-700 font-inter [text-shadow:0_2px_6px_rgba(0,0,0,0.2)]"
          >
            {displaySlide.body}
          </p>
        </div>
        
        {/* Footer and Actions */}
        <div className="mt-auto pt-6">
          {!variant && onEdit && (
            <div className="mb-4">
              <p className="text-xs text-gray-500 mb-2 font-inter">
                <strong className="font-semibold text-gray-600">Visual Hint:</strong> {displaySlide.visual_hint}
              </p>
            </div>
          )}

          <div className="flex justify-between items-end">
            {!variant && onEdit ? (
               <button
                onClick={() => onEdit(slide)}
                className="inline-flex items-center bg-gray-100 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white focus:ring-blue-500 text-sm font-semibold transition-all duration-200 transform hover:scale-105"
              >
                <IconPencil className="w-4 h-4 mr-2" />
                Revise Slide
              </button>
            ) : (
              <div className="flex items-center text-gray-500">
                <IconUser className="w-4 h-4 mr-2" />
                <span className="text-sm font-inter font-medium">Ajay Singhadiya</span>
              </div>
            )}

            {variant && variantOf && onSelectVariant ? (
               <button
                onClick={() => onSelectVariant(variantOf, { headline: variant.headline, body: variant.body })}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white py-2.5 px-4 rounded-lg hover:from-green-600 hover:to-emerald-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white focus:ring-green-500 text-sm font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg"
                >
                    Use Variant {variant.variant_label}
                </button>
            ) : (
                 <span className="text-lg font-semibold text-gray-500 font-poppins">{displaySlide.position_label}</span>
            )}
           
          </div>
           {variant && <p className="text-xs text-gray-600 mt-3 font-inter italic"><strong className="text-gray-700">Notes:</strong> {variant.notes}</p>}
        </div>
      </div>
    </div>
  );
};

export default SlidePreview;