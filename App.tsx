
import React, { useState, useRef, useEffect } from 'react';
import { generateCarousel, generateSlideVariants, generateSlideImage, regenerateSingleSlide } from './services/geminiService';
import { CarouselData, Slide, Tone, Variant } from './types';
import SlidePreview from './components/SlidePreview';
import DownloadableSlide from './components/DownloadableSlide';

const Spinner: React.FC<{className?: string}> = ({className = "h-5 w-5"}) => (
    <svg className={`animate-spin -ml-1 mr-3 ${className} text-white`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const IconSparkles: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);

const IconDownload: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const IconFileText: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
);
  
const IconArchive: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
    </svg>
);


const App: React.FC = () => {
  // Input state
  const [scriptText, setScriptText] = useState<string>('');
  const [tone, setTone] = useState<Tone | ''>('');
  const [slidesCount, setSlidesCount] = useState<number>(5);

  // API response state
  const [carouselData, setCarouselData] = useState<CarouselData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [imageGenStatus, setImageGenStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zipLoading, setZipLoading] = useState<boolean>(false);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);

  // Variant generation state
  const [editingSlide, setEditingSlide] = useState<Slide | null>(null);
  const [suggestionText, setSuggestionText] = useState<string>('');
  const [variants, setVariants] = useState<Variant[]>([]);
  const [variantsLoading, setVariantsLoading] = useState<boolean>(false);
  const [variantsError, setVariantsError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);


  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (editingSlide) {
      setTimeout(() => setIsModalOpen(true), 50);
    } else {
      setIsModalOpen(false);
    }
  }, [editingSlide]);


  const handleGenerate = async () => {
    if (!scriptText.trim()) {
      setError('Please provide a script to generate your carousel.');
      return;
    }
    setLoading(true);
    setError(null);
    setCarouselData(null);
    setImageGenStatus(null);
    try {
      let data = await generateCarousel(scriptText, tone, slidesCount);

      const MAX_RETRIES_PER_SLIDE = 3;
      const TARGET_SCORE = 92;
      const qualityCheckedSlides = [...data.slides];
      let regenerationPerformed = false;

      for (let i = 0; i < qualityCheckedSlides.length; i++) {
        let currentSlide = qualityCheckedSlides[i];
        let retries = 0;
        
        if (currentSlide.viral_score < TARGET_SCORE) {
          regenerationPerformed = true;
        }

        while (currentSlide.viral_score < TARGET_SCORE && retries < MAX_RETRIES_PER_SLIDE) {
          retries++;
          setImageGenStatus(`Enhancing slide ${i + 1}/${data.slides_count} for higher impact (Attempt ${retries})...`);
          
          try {
            const regeneratedSlide = await regenerateSingleSlide(scriptText, currentSlide);
            if (regeneratedSlide.viral_score > currentSlide.viral_score) {
              currentSlide = regeneratedSlide;
            }
          } catch (regenErr) {
            console.error(`Failed to regenerate slide ${i + 1} on attempt ${retries}:`, regenErr);
            break; // Stop trying if an API error occurs
          }
        }
        qualityCheckedSlides[i] = currentSlide;
      }
      
      if (regenerationPerformed) {
          data = { ...data, slides: qualityCheckedSlides };
      }

      setCarouselData(data);
      slideRefs.current = data.slides.map(() => null);

      const updatedSlidesWithImages = [...data.slides];
      for (let i = 0; i < updatedSlidesWithImages.length; i++) {
        try {
            setImageGenStatus(`Generating image for slide ${i + 1}/${data.slides_count}...`);
            const imageUrl = await generateSlideImage(updatedSlidesWithImages[i]);
            updatedSlidesWithImages[i] = { ...updatedSlidesWithImages[i], backgroundImage: imageUrl };
            setCarouselData(prevData => ({ ...prevData!, slides: [...updatedSlidesWithImages] }));
        } catch (imgErr) {
            console.error(`Failed to generate image for slide ${i + 1}:`, imgErr);
        }
      }
      setImageGenStatus(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVariants = async () => {
    if (!editingSlide) return;
    setVariantsLoading(true);
    setVariantsError(null);
    setVariants([]);
    try {
      const data = await generateSlideVariants(scriptText, editingSlide, suggestionText);
      setVariants(data.variants);
    } catch (err) {
      setVariantsError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setVariantsLoading(false);
    }
  };
  
  const handleSelectVariant = (slideId: number, newContent: { headline: string; body: string }) => {
    if (!carouselData) return;
    const updatedSlides = carouselData.slides.map(s =>
      s.id === slideId ? { ...s, ...newContent } : s
    );
    setCarouselData({ ...carouselData, slides: updatedSlides });
    setEditingSlide(null);
    setVariants([]);
    setSuggestionText('');
  };

  const handleDownloadSlide = async (slideIndex: number) => {
    const html2canvas = (window as any).html2canvas;
    if (!html2canvas) {
      alert('Download library is not available. Please try again later.');
      console.error("html2canvas is not loaded.");
      return;
    }

    const node = slideRefs.current[slideIndex];
    if (node) {
      try {
        const canvas = await html2canvas(node, {
            scale: 2, // Higher scale for better quality
            useCORS: true, 
            backgroundColor: null,
        });
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `slide-${slideIndex + 1}.png`;
        link.href = dataUrl;
        link.click();
      } catch (err) {
        console.error('Failed to download slide', err);
        alert('Could not download slide.');
      }
    }
  };

  const handleDownloadAllZip = async () => {
    const html2canvas = (window as any).html2canvas;
    const JSZip = (window as any).JSZip;
    const saveAs = (window as any).saveAs;

    if (!html2canvas || !JSZip || !saveAs) {
      alert('A required download library is not available. Please refresh and try again.');
      return;
    }

    setZipLoading(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < slideRefs.current.length; i++) {
        const node = slideRefs.current[i];
        if (node) {
          const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: null });
          const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
          if (blob) {
            zip.file(`slide-${i + 1}.png`, blob);
          }
        }
      }
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, 'carousel-slides.zip');
    } catch (err) {
      console.error('Failed to create ZIP file', err);
      alert('Could not create ZIP file.');
    } finally {
      setZipLoading(false);
    }
  };

  const handleExportPdf = async () => {
    const html2canvas = (window as any).html2canvas;
    const { jsPDF } = (window as any).jspdf;

    if (!html2canvas || !jsPDF) {
      alert('A required PDF export library is not available. Please refresh and try again.');
      return;
    }
    
    setPdfLoading(true);
    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [1080, 1350]
      });

      for (let i = 0; i < slideRefs.current.length; i++) {
        const node = slideRefs.current[i];
        if (node) {
          const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: null });
          const imgData = canvas.toDataURL('image/png');
          
          if (i > 0) {
            pdf.addPage([1080, 1350], 'portrait');
          }
          pdf.addImage(imgData, 'PNG', 0, 0, 1080, 1350);
        }
      }
      pdf.save('linkedin-carousel.pdf');
    } catch (err) {
      console.error('Failed to export PDF', err);
      alert('Could not export PDF.');
    } finally {
      setPdfLoading(false);
    }
  };

  const isAnyActionLoading = loading || !!imageGenStatus || zipLoading || pdfLoading;

  return (
    <div className="min-h-screen font-inter text-gray-800">
      <header className="container mx-auto px-4 pt-12 pb-8 text-center">
        <h1 className="text-5xl md:text-6xl font-extrabold font-poppins tracking-tight text-gray-900">
          CarouselGen Agent
        </h1>
        <p className="text-gray-600 mt-4 text-lg max-w-2xl mx-auto">
          Transform raw ideas into high-impact LinkedIn carousels. Let our AI creative director craft the perfect narrative for you.
        </p>
      </header>

      <main className="container mx-auto px-4 pb-16">
        <div className="bg-white/70 backdrop-blur-xl border border-gray-200 p-8 rounded-2xl shadow-lg mb-10 transition-all duration-300">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-teal-400 rounded-full flex items-center justify-center text-white font-bold text-xl font-poppins shadow-md">1</div>
            <h2 className="text-3xl font-bold font-poppins text-gray-900">Craft Your Narrative</h2>
          </div>
          <textarea
            value={scriptText}
            onChange={(e) => setScriptText(e.target.value)}
            placeholder="Paste your LinkedIn post script, bullet points, or raw ideas here..."
            className="w-full h-48 p-5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-inter transition-all bg-gray-50 text-gray-900 placeholder-gray-500 text-lg"
            disabled={isAnyActionLoading}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div>
              <label htmlFor="tone" className="block text-sm font-medium text-gray-600 mb-2">Tone (optional)</label>
              <select
                id="tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as Tone | '')}
                className="block w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white text-gray-900"
                disabled={isAnyActionLoading}
              >
                <option value="">Default</option>
                <option value="aggressive">Aggressive</option>
                <option value="curiosity">Curiosity</option>
                <option value="question">Question</option>
                <option value="negative">Negative</option>
              </select>
            </div>
            <div>
              <label htmlFor="slidesCount" className="block text-sm font-medium text-gray-600 mb-2">Number of Slides</label>
              <select
                id="slidesCount"
                value={slidesCount}
                onChange={(e) => setSlidesCount(Number(e.target.value))}
                className="block w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white text-gray-900"
                disabled={isAnyActionLoading}
              >
                <option value={5}>5 Slides</option>
                <option value={6}>6 Slides</option>
              </select>
            </div>
          </div>
          <div className="mt-8 text-center">
            <button
              onClick={handleGenerate}
              disabled={isAnyActionLoading}
              className="w-full inline-flex items-center justify-center bg-gradient-to-r from-blue-500 to-teal-400 text-white py-4 px-8 rounded-lg text-lg font-semibold disabled:opacity-60 disabled:cursor-not-allowed shadow-lg hover:shadow-blue-500/30 transition-all duration-300 ease-in-out transform hover:scale-105 font-poppins group"
            >
              {loading && <Spinner />}
              {!loading && <IconSparkles className="w-6 h-6 mr-3 transition-transform duration-300 group-hover:rotate-12" />}
              {loading ? 'Generating Text...' : (imageGenStatus ? imageGenStatus : 'Generate Carousel')}
            </button>
            {imageGenStatus && loading && <p className="text-blue-600 mt-4 animate-pulse font-semibold">{imageGenStatus}</p>}
          </div>
        </div>

        {error && <div className="bg-red-50 border border-red-400 text-red-700 p-4 rounded-lg shadow-md mb-8" role="alert">{error}</div>}

        {carouselData && (
          <div className="animate-fadeIn">
            <div className="bg-white/70 backdrop-blur-xl border border-gray-200 p-8 rounded-2xl shadow-lg mb-10">
                <h2 className="text-3xl font-bold mb-3 font-poppins text-gray-900">Carousel Ready!</h2>
                <p className="text-gray-600 mb-2"><strong>Template Recommendation:</strong> <span className="text-blue-600 font-semibold">{carouselData.template_recommendation}</span></p>
                <p className="text-gray-600"><strong>Rationale:</strong> {carouselData.overall_rationale}</p>
            </div>
            
            <div className="bg-white/70 backdrop-blur-xl border border-gray-200 p-8 rounded-2xl shadow-lg mb-10">
                <h2 className="text-3xl font-bold mb-6 font-poppins text-gray-900">Export Options</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button
                        onClick={handleExportPdf}
                        disabled={isAnyActionLoading}
                        className="w-full inline-flex items-center justify-center bg-gradient-to-r from-red-500 to-orange-500 text-white py-3 px-6 rounded-lg text-base font-semibold disabled:opacity-60 disabled:cursor-not-allowed shadow-lg hover:shadow-red-500/30 transition-all duration-300 ease-in-out transform hover:scale-105 font-poppins group"
                        >
                        {pdfLoading && <Spinner className="h-6 w-6" />}
                        {!pdfLoading && <IconFileText className="w-6 h-6 mr-3" />}
                        {pdfLoading ? 'Exporting PDF...' : 'Export to PDF'}
                    </button>
                    <button
                        onClick={handleDownloadAllZip}
                        disabled={isAnyActionLoading}
                        className="w-full inline-flex items-center justify-center bg-gray-700 text-white py-3 px-6 rounded-lg text-base font-semibold disabled:opacity-60 disabled:cursor-not-allowed shadow-lg hover:shadow-gray-700/30 transition-all duration-300 ease-in-out transform hover:scale-105 font-poppins group"
                        >
                        {zipLoading && <Spinner className="h-6 w-6" />}
                        {!zipLoading && <IconArchive className="w-6 h-6 mr-3" />}
                        {zipLoading ? 'Zipping Files...' : 'Download All (.zip)'}
                    </button>
                </div>
            </div>

            <h2 className="text-4xl font-bold mb-8 text-gray-900 font-poppins text-center">Review & Download Your Slides</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {carouselData.slides.map((slide, index) => (
                <div key={slide.id} className="flex flex-col group">
                  <SlidePreview slide={slide} onEdit={() => { setEditingSlide(slide); setVariants([]); setSuggestionText(''); setVariantsError(null); }} />
                  <button onClick={() => handleDownloadSlide(index)} className="mt-4 inline-flex items-center justify-center bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 font-semibold transition-all duration-200 transform group-hover:scale-105 shadow-sm border border-gray-200">
                    <IconDownload className="w-5 h-5 mr-2"/>
                    Download Slide {index + 1}
                  </button>
                </div>
              ))}
            </div>
            
            <div className="bg-white/70 backdrop-blur-xl border border-gray-200 p-8 rounded-2xl shadow-lg my-12">
                <h3 className="text-3xl font-bold mb-6 font-poppins text-gray-900">Captions & Hashtags</h3>
                <div className="space-y-8">
                    {Object.entries(carouselData.captions).map(([key, value]) => (
                        <div key={key}>
                            <strong className="text-gray-800 font-semibold capitalize text-lg">{key}:</strong>
                            <p className="bg-gray-50 p-4 rounded-lg mt-2 text-gray-700 border border-gray-200">{value}</p>
                        </div>
                    ))}
                    <div>
                        <strong className="text-gray-800 font-semibold text-lg">Hashtags:</strong>
                        <p className="bg-gray-50 p-4 rounded-lg mt-2 text-blue-600 font-medium border border-gray-200">{carouselData.hashtags.join(' ')}</p>
                    </div>
                </div>
            </div>
          </div>
        )}
      </main>
      
      <div style={{ position: 'fixed', top: '-10000px', left: '-10000px' }}>
        {carouselData?.slides.map((slide, index) => (
            <DownloadableSlide
                key={slide.id}
                ref={el => { if(slideRefs.current) slideRefs.current[index] = el }}
                slide={slide}
            />
        ))}
      </div>

      {editingSlide && (
        <div className={`fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 transition-opacity duration-300 ease-out ${isModalOpen ? 'opacity-100' : 'opacity-0'}`}>
          <div className={`bg-white rounded-2xl shadow-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto transform transition-all duration-300 ease-out ${isModalOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-3xl font-bold font-poppins text-gray-900">Revise Slide {editingSlide.position_label}</h2>
              <button onClick={() => setEditingSlide(null)} className="text-gray-400 hover:text-gray-800 text-4xl leading-none transition-colors">&times;</button>
            </div>
            <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
                <h3 className="font-semibold font-poppins text-gray-800">Current Version</h3>
                <p className="text-gray-600 mt-1"><strong>Headline:</strong> {editingSlide.headline}</p>
                <p className="text-gray-600"><strong>Body:</strong> {editingSlide.body}</p>
            </div>
            
            <h3 className="text-xl font-semibold mb-3 font-poppins text-gray-900">Suggest a change (optional)</h3>
            <textarea
                value={suggestionText}
                onChange={(e) => setSuggestionText(e.target.value)}
                placeholder="e.g., 'make it punchier' or 'add a statistic about AI'"
                className="w-full p-4 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white text-gray-900 placeholder-gray-500"
            />
            <button
                onClick={handleGenerateVariants}
                disabled={variantsLoading}
                className="w-full inline-flex items-center justify-center bg-gradient-to-r from-blue-500 to-teal-400 text-white py-3 px-4 rounded-lg hover:from-blue-600 hover:to-teal-500 disabled:opacity-60 font-poppins transition-all duration-200 shadow-lg hover:shadow-blue-500/30"
            >
                {variantsLoading && <Spinner />}
                {variantsLoading ? 'Generating Variants...' : 'Generate 2 New Variants'}
            </button>

            {variantsError && <div className="bg-red-50 border border-red-400 text-red-700 p-4 rounded-lg mt-4">{variantsError}</div>}

            {variants.length > 0 && (
                <div className="mt-8 animate-fadeIn">
                    <h3 className="text-2xl font-bold mb-4 font-poppins text-gray-900">Generated Variants</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {variants.map(variant => (
                             <SlidePreview
                                key={variant.variant_label}
                                slide={editingSlide}
                                variant={variant}
                                variantOf={editingSlide.id}
                                onSelectVariant={handleSelectVariant}
                            />
                        ))}
                    </div>
                </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;