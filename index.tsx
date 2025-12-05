import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

// --- Types & Data ---

type Tab = 'read' | 'quotes' | 'summary' | 'quiz' | 'game';

interface Sentence {
  original: string;
  translation: string;
}

interface Quote {
  id: number;
  text: string;
  translation: string;
  analysis: string;
}

interface Question {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const ARTICLE_DATA: Sentence[] = [
  {
    original: "夫般若虛玄者，蓋是三乘之宗極也，無相之玄門也。",
    translation: "般若智慧深奧玄妙，它是聲聞、緣覺、菩薩三乘佛法的最高宗旨，是通向無相真理的玄妙之門。"
  },
  {
    original: "夫真諦自無，故雖假而不有；世諦假有，故雖無而不虛。",
    translation: "從真諦（究極真理）來看，萬法本無自性，所以雖然有假象，但並非實有；從世諦（世俗真理）來看，萬法假借因緣而生，所以雖然無自性，但並非完全虛無。"
  },
  {
    original: "雖有而無，所謂非有；雖無而有，所謂非無。",
    translation: "雖然呈現有相，但本性空寂，這叫做「非有」；雖然本性空寂，但能呈現假相，這叫做「非無」。"
  },
  {
    original: "如此，則非無物也，物非真物。物非真物，故於何而可物？",
    translation: "這樣看來，並不是沒有萬物，只是萬物不是真實不變的實體。既然萬物不是真實的實體，又如何能把執著為實有的東西呢？"
  },
  {
    original: "故即萬物之自虛，不待宰割以求通也。",
    translation: "所以，就著萬物當下的狀態就知道它是虛幻的，不需要等到它毀滅破碎後才明白它是空的。"
  }
];

const GOLDEN_QUOTES: Quote[] = [
  {
    id: 1,
    text: "不真，故非有；不空，故非無。",
    translation: "因為不真實（無自性），所以不是實有；因為不是絕對的空無（有假相），所以不是虛無。",
    analysis: "這是《不真空論》的核心論點。打破了「有」與「無」的二元對立，建立了「中道」觀。萬法如幻如化，既不能執著為實有，也不能斷滅為虛無。"
  },
  {
    id: 2,
    text: "即物以明法，不待謝而無體。",
    translation: "就著當下的事物來說明佛法真理，不需要等待事物消逝了才知道它沒有本體。",
    analysis: "這是「當體即空」的思想。很多初學者認為要東西壞了才是空（析色入空），僧肇大師指出，事物存在的當下，其本性就是空的，無需等待壞滅。"
  },
  {
    id: 3,
    text: "雖有而不有，雖無而不無。",
    translation: "雖然看似有，但並非實有；雖然本性無，但並非什麼都沒有。",
    analysis: "強調了現象（假有）與本質（性空）的辯證統一。這句話極具文學美感，同時精準概括了緣起性空的哲學。"
  },
  {
    id: 4,
    text: "萬物之自虛，豈假宰割而後無哉？",
    translation: "萬物本來就是虛幻的，哪裡需要等到被分割破壞後才成為無呢？",
    analysis: "反駁了小乘佛教「析空」的觀點。大乘空宗強調本性空，不需要物理上的破壞來證實空。"
  },
  {
    id: 5,
    text: "不動真際，為諸法立處。",
    translation: "在不離開真理本際的情況下，建立萬法的安立之處。",
    analysis: "真理（空）並不是要消滅萬法，而是萬法就建立在空性之上。正如畫布是空的，才能畫出萬千景象。"
  }
];

const QUIZ_DATA: Question[] = [
  {
    id: 1,
    question: "《不真空論》中的「不真」是指什麼？",
    options: [
      "世界完全不存在，是幻覺",
      "萬物雖然有形象，但沒有真實不變的自性",
      "只有精神是真實的，物質是假的",
      "真理是不可以被認識的"
    ],
    correctIndex: 1,
    explanation: "「不真」意指萬法由因緣和合而生，沒有獨立、永恆的「自性」，所以叫「不真」，但並非完全不存在。"
  },
  {
    id: 2,
    question: "僧肇大師反對的一種錯誤空觀是「心無義」，它的意思是？",
    options: [
      "心裡不執著萬物，但承認萬物存在",
      "心裡沒有雜念",
      "心裡認為萬物都不存在，無視外在世界",
      "心體本來就是空的"
    ],
    correctIndex: 0,
    explanation: "僧肇所破的「心無義」是指：心不執著外物，這很好，但如果因此認為外物本身不存在（不承認萬物的假有），那就是錯誤的。"
  },
  {
    id: 3,
    question: "「不待謝而無體」中的「謝」是什麼意思？",
    options: [
      "感謝",
      "凋謝、消逝",
      "拒絕",
      "代謝"
    ],
    correctIndex: 1,
    explanation: "「謝」在這裡指事物的毀滅或消逝。這句話意指不需要等到事物毀滅了才明白它是空的。"
  }
];

// --- Components ---

// 1. Navigation
const Header = ({ activeTab, onTabChange }: { activeTab: Tab; onTabChange: (t: Tab) => void }) => {
  return (
    <header style={{ 
      backgroundColor: '#3d3b38', 
      color: '#e0dcd5', 
      padding: '1.5rem', 
      textAlign: 'center',
      borderBottom: '4px solid #8c3b2d'
    }}>
      <h1 style={{ fontFamily: '"Ma Shan Zheng", cursive', fontSize: '2.5rem', margin: '0 0 1rem 0' }}>不真空論</h1>
      <p style={{ opacity: 0.8, marginBottom: '1.5rem', fontStyle: 'italic' }}>僧肇大師的般若智慧 • 虛而不妄</p>
      <nav style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        {[
          { id: 'read', label: '📖 對照閱讀' },
          { id: 'quotes', label: '💎 五大金句' },
          { id: 'summary', label: '📜 核心總結' },
          { id: 'quiz', label: '✍️ 練習題' },
          { id: 'game', label: '🎮 悟道遊戲' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id as Tab)}
            style={{
              background: activeTab === tab.id ? '#e0dcd5' : 'transparent',
              color: activeTab === tab.id ? '#3d3b38' : '#e0dcd5',
              border: '1px solid #e0dcd5',
              padding: '0.5rem 1rem',
              borderRadius: '4px',
              cursor: 'pointer',
              fontFamily: '"Noto Serif SC", serif',
              transition: 'all 0.3s ease',
              fontWeight: 'bold'
            }}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  );
};

// Animation Wrapper Component
const FadeInBlock = ({ children }: { children: React.ReactNode }) => {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      });
    }, { threshold: 0.1 });
    
    const currentElement = domRef.current;
    if (currentElement) observer.observe(currentElement);
    
    return () => {
      if (currentElement) observer.unobserve(currentElement);
    };
  }, []);

  return (
    <div
      ref={domRef}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
        transition: 'opacity 0.8s ease-out, transform 0.8s ease-out',
      }}
    >
      {children}
    </div>
  );
};

// 2. Reader View
const ReaderView = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show button when page is scrolled down more than 300px
      setShowScrollTop(window.scrollY > 300);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '2rem auto', padding: '0 1rem', position: 'relative' }}>
      <h2 style={{ textAlign: 'center', color: '#8c3b2d', fontFamily: '"Zhi Mang Xing", cursive', fontSize: '2rem' }}>原文與白話對照</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {ARTICLE_DATA.map((item, index) => (
          <React.Fragment key={index}>
            <FadeInBlock>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: '1fr 1fr', 
                gap: '2rem', 
                background: '#fff', 
                padding: '1.5rem', 
                borderRadius: '8px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                borderLeft: '4px solid #3d3b38'
              }}>
                <div style={{ borderRight: '1px dashed #ccc', paddingRight: '1rem' }}>
                  <p style={{ fontSize: '1.1rem', lineHeight: '1.8', margin: 0, fontWeight: 'bold', color: '#333' }}>{item.original}</p>
                </div>
                <div>
                  <p style={{ fontSize: '1rem', lineHeight: '1.8', margin: 0, color: '#555' }}>{item.translation}</p>
                </div>
              </div>
            </FadeInBlock>
          </React.Fragment>
        ))}
      </div>

      {showScrollTop && (
        <button
          onClick={scrollToTop}
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            backgroundColor: '#8c3b2d',
            color: '#fff',
            border: 'none',
            borderRadius: '50%',
            width: '50px',
            height: '50px',
            fontSize: '1.5rem',
            cursor: 'pointer',
            boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            transition: 'transform 0.3s ease, background-color 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.1)';
            e.currentTarget.style.backgroundColor = '#a64436';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.backgroundColor = '#8c3b2d';
          }}
          title="回到頂部"
        >
          ↑
        </button>
      )}

      <style>{`
        @media (max-width: 768px) {
          div[style*="grid-template-columns"] {
            grid-template-columns: 1fr !important;
          }
          div[style*="border-right"] {
            border-right: none !important;
            border-bottom: 1px dashed #ccc;
            padding-bottom: 1rem;
            padding-right: 0 !important;
          }
        }
      `}</style>
    </div>
  );
};

// 3. Quotes View
const QuotesView = () => {
  return (
    <div style={{ maxWidth: '900px', margin: '2rem auto', padding: '0 1rem' }}>
      <h2 style={{ textAlign: 'center', color: '#8c3b2d', fontFamily: '"Zhi Mang Xing", cursive', fontSize: '2rem' }}>五大金句提煉</h2>
      <div style={{ display: 'grid', gap: '2rem' }}>
        {GOLDEN_QUOTES.map((quote) => (
          <div key={quote.id} style={{ 
            background: '#fff', 
            padding: '2rem', 
            borderRadius: '12px',
            position: 'relative',
            boxShadow: '0 10px 20px rgba(0,0,0,0.05)'
          }}>
            <div style={{ 
              position: 'absolute', 
              top: '-15px', 
              left: '20px', 
              background: '#8c3b2d', 
              color: '#fff', 
              padding: '0.2rem 1rem', 
              borderRadius: '20px',
              fontSize: '0.9rem',
              fontWeight: 'bold'
            }}>
              金句 {quote.id}
            </div>
            <h3 style={{ fontSize: '1.4rem', color: '#2c2c2c', margin: '1rem 0 0.5rem 0', fontFamily: '"Ma Shan Zheng", cursive' }}>
              「{quote.text}」
            </h3>
            <p style={{ color: '#666', fontStyle: 'italic', marginBottom: '1.5rem', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
              {quote.translation}
            </p>
            <div>
              <span style={{ background: '#e0dcd5', color: '#3d3b38', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', marginRight: '0.5rem' }}>解析</span>
              <span style={{ lineHeight: '1.6', color: '#444' }}>{quote.analysis}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 4. Summary View
const SummaryView = () => {
  return (
    <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '2rem', background: '#fff', borderRadius: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
      <h2 style={{ textAlign: 'center', color: '#8c3b2d', fontFamily: '"Zhi Mang Xing", cursive', fontSize: '2rem' }}>總結：什麼是「不真空」？</h2>
      <div style={{ lineHeight: '1.8', fontSize: '1.1rem', color: '#333' }}>
        <p>
          《不真空論》是僧肇大師《肇論》中的一篇，主要探討「般若性空」的真理。
        </p>
        <h3 style={{ color: '#3d3b38', borderLeft: '4px solid #8c3b2d', paddingLeft: '10px', marginTop: '2rem' }}>核心問題</h3>
        <p>
          在僧肇之前，許多人對「空」有誤解。主要有三種錯誤觀點：
        </p>
        <ul style={{ background: '#f9f9f9', padding: '1.5rem 2rem', borderRadius: '8px' }}>
          <li><strong>心無義：</strong> 認為「空」就是心裡不執著，但忽略了外在事物本身的虛幻性。</li>
          <li><strong>即色義：</strong> 認為物質（色）本身不是空，要分析到物質沒了才是空（這是小乘的看法）。</li>
          <li><strong>本無義：</strong> 認為「空」就是原本什麼都沒有，這是把空當作了虛無。</li>
        </ul>
        <h3 style={{ color: '#3d3b38', borderLeft: '4px solid #8c3b2d', paddingLeft: '10px', marginTop: '2rem' }}>僧肇的解答</h3>
        <p>
          僧肇提出<strong>「不真空」</strong>：
        </p>
        <p>
          萬物不是真實的（不真），因為它們是因緣和合的，隨時在變；<br/>
          但萬物也不是空的什麼都沒有（不空），因為它們確確實實呈現出了假象和作用。
        </p>
        <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '1.2rem', marginTop: '2rem', color: '#8c3b2d' }}>
          「非真非空，名為中道。」
        </p>
      </div>
    </div>
  );
};

// 5. Quiz View
const QuizView = () => {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showResult, setShowResult] = useState<Record<number, boolean>>({});

  const handleSelect = (qId: number, optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [qId]: optionIndex }));
    setShowResult(prev => ({ ...prev, [qId]: true }));
  };

  return (
    <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '0 1rem' }}>
      <h2 style={{ textAlign: 'center', color: '#8c3b2d', fontFamily: '"Zhi Mang Xing", cursive', fontSize: '2rem' }}>學修測驗</h2>
      {QUIZ_DATA.map((q, idx) => (
        <div key={q.id} style={{ 
          background: '#fff', 
          marginBottom: '2rem', 
          borderRadius: '8px', 
          overflow: 'hidden',
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
        }}>
          <div style={{ padding: '1.5rem', background: '#3d3b38', color: '#fff' }}>
            <span style={{ fontWeight: 'bold', marginRight: '10px' }}>Q{idx + 1}.</span>
            {q.question}
          </div>
          <div style={{ padding: '1.5rem' }}>
            {q.options.map((opt, optIdx) => {
              const isSelected = answers[q.id] === optIdx;
              const isCorrect = q.correctIndex === optIdx;
              const revealed = showResult[q.id];
              
              let bgColor = '#f4f1ea';
              let borderColor = 'transparent';
              
              if (revealed) {
                if (isCorrect) {
                  bgColor = '#d4edda';
                  borderColor = '#c3e6cb';
                } else if (isSelected) {
                  bgColor = '#f8d7da';
                  borderColor = '#f5c6cb';
                }
              }

              return (
                <button
                  key={optIdx}
                  onClick={() => !revealed && handleSelect(q.id, optIdx)}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '1rem',
                    marginBottom: '0.5rem',
                    borderRadius: '4px',
                    border: `1px solid ${revealed ? borderColor : '#ddd'}`,
                    background: bgColor,
                    cursor: revealed ? 'default' : 'pointer',
                    transition: 'background 0.2s'
                  }}
                >
                  {opt}
                </button>
              );
            })}
            
            {showResult[q.id] && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: '#e2e3e5', borderRadius: '4px', fontSize: '0.9rem' }}>
                <strong>解析：</strong> {q.explanation}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

// 6. Game View - "Illusion Catcher" / "Middle Way Balance"
const GameView = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover'>('start');
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState("接住「緣起」的氣泡，避開「永恆」與「虛無」！");

  // Game logic state
  const playerRef = useRef({ x: 250, width: 60, height: 60 }); // A "Mind" basket
  const itemsRef = useRef<{x: number, y: number, type: 'good' | 'bad_real' | 'bad_void', text: string, speed: number}[]>([]);
  const requestRef = useRef<number>(0);
  const scoreRef = useRef(0);

  const WORDS = {
    good: ["如幻", "緣起", "假名", "不真", "非無", "水中月"], // Middle Way concepts
    bad_real: ["永恆", "自性", "絕對", "實體", "不變"], // Realism (Eternalism)
    bad_void: ["斷滅", "虛無", "死寂", "空無", "頑空"] // Nihilism
  };

  const spawnItem = () => {
    const types: ('good' | 'bad_real' | 'bad_void')[] = ['good', 'bad_real', 'bad_void'];
    const type = types[Math.floor(Math.random() * types.length)];
    const textList = WORDS[type];
    const text = textList[Math.floor(Math.random() * textList.length)];
    
    itemsRef.current.push({
      x: Math.random() * (500 - 60) + 30, // Canvas width 500
      y: -50,
      type,
      text,
      speed: 1.5 + Math.random() * 1.5
    });
  };

  const updateGame = () => {
    if (gameState !== 'playing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Player (The Mind/Wisdom Bowl)
    ctx.fillStyle = '#8c3b2d';
    ctx.beginPath();
    ctx.arc(playerRef.current.x, canvas.height - 40, 30, 0, Math.PI, false); // Bowl shape
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '16px serif';
    ctx.textAlign = 'center';
    ctx.fillText("般若", playerRef.current.x, canvas.height - 35);

    // Spawn items occasionally
    if (Math.random() < 0.02) spawnItem();

    // Update and Draw Items
    for (let i = itemsRef.current.length - 1; i >= 0; i--) {
      const item = itemsRef.current[i];
      item.y += item.speed;

      // Draw Bubble
      ctx.beginPath();
      ctx.arc(item.x, item.y, 25, 0, Math.PI * 2);
      if (item.type === 'good') ctx.fillStyle = 'rgba(212, 175, 55, 0.8)'; // Gold
      else if (item.type === 'bad_real') ctx.fillStyle = 'rgba(50, 50, 50, 0.8)'; // Dark/Heavy
      else ctx.fillStyle = 'rgba(200, 200, 200, 0.5)'; // Ghostly/Void
      ctx.fill();
      ctx.strokeStyle = '#333';
      ctx.stroke();

      // Text
      ctx.fillStyle = '#000';
      ctx.font = '14px "Noto Serif SC"';
      ctx.fillText(item.text, item.x, item.y + 5);

      // Collision Detection
      const dist = Math.hypot(item.x - playerRef.current.x, item.y - (canvas.height - 40));
      if (dist < 55) {
        // Hit
        if (item.type === 'good') {
          scoreRef.current += 10;
          setScore(scoreRef.current);
          setMessage("太棒了！領悟「" + item.text + "」！");
        } else if (item.type === 'bad_real') {
          scoreRef.current -= 5;
          setScore(scoreRef.current);
          setMessage("執著「" + item.text + "」，落入有見！");
        } else {
          scoreRef.current -= 5;
          setScore(scoreRef.current);
          setMessage("落入「" + item.text + "」，那是斷滅空！");
        }
        itemsRef.current.splice(i, 1);
        continue;
      }

      // Remove if off screen
      if (item.y > canvas.height + 30) {
         itemsRef.current.splice(i, 1);
      }
    }

    requestRef.current = requestAnimationFrame(updateGame);
  };

  useEffect(() => {
    if (gameState === 'playing') {
      itemsRef.current = [];
      scoreRef.current = 0;
      setScore(0);
      requestRef.current = requestAnimationFrame(updateGame);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (gameState !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    playerRef.current.x = x;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (gameState !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.touches[0].clientX - rect.left;
    playerRef.current.x = x;
  };

  return (
    <div style={{ textAlign: 'center', margin: '2rem auto', maxWidth: '600px' }}>
      <h2 style={{ color: '#8c3b2d', fontFamily: '"Zhi Mang Xing", cursive', fontSize: '2rem' }}>中道智慧遊戲</h2>
      <p style={{ minHeight: '1.5rem', color: '#555', fontWeight: 'bold' }}>{message}</p>
      
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <canvas 
          ref={canvasRef} 
          width={500} 
          height={400}
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          style={{ 
            background: '#fff', 
            border: '4px solid #3d3b38', 
            borderRadius: '4px',
            cursor: 'none',
            touchAction: 'none',
            boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
          }}
        />
        
        {gameState !== 'playing' && (
          <div style={{
            position: 'absolute',
            top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(255,255,255,0.85)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10
          }}>
            <h3 style={{ fontSize: '1.5rem', color: '#3d3b38' }}>
              {gameState === 'start' ? '悟道挑戰' : '遊戲結束'}
            </h3>
            <p style={{ maxWidth: '80%', lineHeight: '1.6' }}>
              {gameState === 'start' 
                ? '請移動「般若碗」接住代表「中道」的金色詞彙（如：緣起、如幻）。\n避開執著實有的黑色詞彙（如：永恆）和執著虛無的灰色詞彙。' 
                : `你的悟性得分：${score}`
              }
            </p>
            <button 
              onClick={() => setGameState('playing')}
              style={{
                marginTop: '1rem',
                padding: '0.8rem 2rem',
                fontSize: '1.2rem',
                background: '#8c3b2d',
                color: '#fff',
                border: 'none',
                borderRadius: '50px',
                cursor: 'pointer'
              }}
            >
              {gameState === 'start' ? '開始修行' : '再次挑戰'}
            </button>
          </div>
        )}
      </div>
      
      <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center', gap: '2rem', fontSize: '0.9rem', color: '#666' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#d4af37' }}></div> 正見 (加分)
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#333' }}></div> 常見 (扣分)
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ccc' }}></div> 斷見 (扣分)
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('read');

  return (
    <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main style={{ flex: 1, paddingBottom: '3rem' }}>
        {activeTab === 'read' && <ReaderView />}
        {activeTab === 'quotes' && <QuotesView />}
        {activeTab === 'summary' && <SummaryView />}
        {activeTab === 'quiz' && <QuizView />}
        {activeTab === 'game' && <GameView />}
      </main>

      <footer style={{ 
        textAlign: 'center', 
        padding: '1.5rem', 
        background: '#e0dcd5', 
        color: '#666', 
        fontSize: '0.9rem',
        borderTop: '1px solid #ccc'
      }}>
        <p>不真空論 • 僧肇大師 | 數位學習體驗</p>
      </footer>
    </div>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
}
