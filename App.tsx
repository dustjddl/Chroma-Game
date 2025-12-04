import React, { useState, useCallback } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { Button } from './components/Button';
import { GameState, PlayerColor, HighScore } from './types';
import { GAME_DURATION_SEC } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [finalScore, setFinalScore] = useState(0);
  const [survivalTime, setSurvivalTime] = useState(0);
  
  // HUD State
  const [hudTime, setHudTime] = useState(0);
  const [hudScore, setHudScore] = useState(0);

  // Tutorial State
  const [tutorialStep, setTutorialStep] = useState(0);

  // Leaderboard (local dummy)
  const [leaderboard, setLeaderboard] = useState<HighScore[]>([
    { date: '2023-10-01', score: 2500, timeSurvived: '05:00' },
    { date: '2023-10-02', score: 1800, timeSurvived: '03:45' },
  ]);

  const startGame = () => {
    setGameState(GameState.PLAYING);
    setHudTime(0);
    setHudScore(0);
  };

  const startTutorial = () => {
    setTutorialStep(0);
    setGameState(GameState.TUTORIAL);
  };

  const nextTutorialStep = () => {
    if (tutorialStep < 3) {
      setTutorialStep(prev => prev + 1);
    } else {
      startGame();
    }
  };

  const handleGameOver = useCallback((score: number, time: number) => {
    setFinalScore(score);
    setSurvivalTime(time);
    setGameState(GameState.GAME_OVER);
  }, []);

  const handleVictory = useCallback((score: number, time: number) => {
    setFinalScore(score);
    setSurvivalTime(time);
    setGameState(GameState.VICTORY);
  }, []);

  const handleUpdateHUD = useCallback((time: number, score: number) => {
    setHudTime(time);
    setHudScore(score);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const saveScore = () => {
    const newEntry: HighScore = {
      date: new Date().toISOString().split('T')[0],
      score: finalScore,
      timeSurvived: formatTime(survivalTime)
    };
    const newLeaderboard = [...leaderboard, newEntry].sort((a, b) => b.score - a.score).slice(0, 5);
    setLeaderboard(newLeaderboard);
    setGameState(GameState.MENU);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      
      {/* MENU SCREEN */}
      {gameState === GameState.MENU && (
        <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl text-center">
          <h1 className="text-5xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-lime-500 to-blue-500 drop-shadow-lg">
            좀비 서바이벌: 듀얼 스쿼드
          </h1>
          <div className="inline-block bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-sm font-bold tracking-wide mb-6 border border-slate-700">
            2인 협동 모드
          </div>
          <p className="text-slate-400 mb-8 max-w-lg mx-auto leading-relaxed">
            5분 동안 좀비 웨이브에서 생존하세요. <br/>
            두 명의 플레이어가 협동하여 서로의 등을 지켜야 합니다.
          </p>
          
          <div className="flex flex-col gap-4 w-full max-w-md mx-auto mb-10">
            <Button onClick={startGame} className="py-4 text-xl shadow-xl shadow-lime-900/20 bg-gradient-to-r from-lime-600 to-green-700 hover:from-lime-500 hover:to-green-600">
              바로 작전 시작
            </Button>
            <Button onClick={startTutorial} variant="secondary" className="py-3 text-lg border-dashed border-2">
              🎓 튜토리얼
            </Button>
          </div>

          <div className="text-left bg-slate-950 p-4 rounded-lg border border-slate-800 max-w-md mx-auto">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">생존 랭킹</h4>
            {leaderboard.map((entry, i) => (
              <div key={i} className="flex justify-between text-sm text-slate-300 py-1 border-b border-slate-800 last:border-0">
                <span>{entry.date}</span>
                <span className="font-mono text-yellow-500">{entry.score}점 ({entry.timeSurvived})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TUTORIAL SCREEN */}
      {gameState === GameState.TUTORIAL && (
        <div className="max-w-3xl w-full bg-slate-900 border border-slate-700 p-8 rounded-2xl shadow-2xl relative">
          <div className="absolute top-0 left-0 w-full h-2 bg-slate-800 rounded-t-2xl overflow-hidden">
            <div 
              className="h-full bg-lime-500 transition-all duration-300"
              style={{ width: `${((tutorialStep + 1) / 4) * 100}%` }}
            ></div>
          </div>

          <div className="text-center mb-8 mt-4">
            <h2 className="text-3xl font-bold text-white mb-2">튜토리얼</h2>
            <p className="text-slate-400">생존을 위한 필수 수칙을 익히십시오. ({tutorialStep + 1}/4)</p>
          </div>

          {/* SLIDE 1: Intro */}
          {tutorialStep === 0 && (
            <div className="text-center animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="bg-slate-950 p-8 rounded-xl border border-slate-800 mb-6 flex justify-center items-center gap-12">
                <div className="flex flex-col items-center">
                   <div className="w-16 h-16 rounded-full bg-red-500 border-4 border-slate-300 shadow-lg shadow-red-500/50 mb-4"></div>
                   <span className="font-bold text-red-500">P1 (Red)</span>
                </div>
                <div className="text-2xl font-black text-slate-600">+</div>
                <div className="flex flex-col items-center">
                   <div className="w-16 h-16 rounded-full bg-blue-500 border-4 border-slate-300 shadow-lg shadow-blue-500/50 mb-4"></div>
                   <span className="font-bold text-blue-500">P2 (Blue)</span>
                </div>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">2인 1조 협동 미션</h3>
              <p className="text-slate-300 leading-relaxed">
                이 구역은 혼자서 살아남을 수 없습니다.<br/>
                한 화면에서 두 명의 플레이어가 동시에 움직이며 서로를 보호해야 합니다.
              </p>
            </div>
          )}

          {/* SLIDE 2: Combat */}
          {tutorialStep === 1 && (
            <div className="text-center animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-slate-950 p-6 rounded-xl border border-green-900/50">
                  <h4 className="text-green-400 font-bold mb-4">✅ 올바른 처치</h4>
                  <div className="flex justify-center items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-red-500 border-2 border-white"></div>
                    <span className="text-slate-500">💥</span>
                    <div className="w-10 h-10 rounded-full bg-red-900 border-2 border-red-500 opacity-50 scale-75"></div>
                  </div>
                  <p className="text-sm text-slate-400 mt-4">
                    같은 색 좀비와 충돌하면<br/><span className="text-lime-400 font-bold">처치 + 점수 획득</span>
                  </p>
                </div>
                <div className="bg-slate-950 p-6 rounded-xl border border-red-900/50">
                  <h4 className="text-red-400 font-bold mb-4">❌ 잘못된 충돌</h4>
                  <div className="flex justify-center items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-red-500 border-2 border-white"></div>
                    <span className="text-slate-500">💥</span>
                    <div className="w-10 h-10 rounded-full bg-blue-500 border-2 border-blue-300 animate-pulse"></div>
                  </div>
                  <p className="text-sm text-slate-400 mt-4">
                    다른 색 좀비와 충돌하면<br/><span className="text-yellow-400 font-bold">2초간 기절 (STUN)</span>
                  </p>
                </div>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">색상 매칭 전투</h3>
              <p className="text-slate-300">
                자신과 <span className="text-lime-400 font-bold">같은 색의 좀비</span>만 막아낼 수 있습니다.<br/>
                파트너를 향해 오는 좀비를 대신 몸으로 막아주세요!
              </p>
            </div>
          )}

           {/* SLIDE 3: Hazards */}
           {tutorialStep === 2 && (
            <div className="text-center animate-in fade-in slide-in-from-right-4 duration-300">
               <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 mb-6 flex justify-around items-center">
                  <div className="text-center">
                    <div className="w-20 h-20 bg-slate-800 border-2 border-red-500/50 rounded flex items-center justify-center mb-2 mx-auto relative overflow-hidden">
                       <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(239,68,68,0.2)_50%,transparent_75%,transparent_100%)] bg-[length:10px_10px]"></div>
                       <span className="text-red-500 font-bold text-xs">WARNING</span>
                    </div>
                    <span className="text-sm text-slate-300">독극물 장판 회피</span>
                  </div>
                  <div className="text-center">
                     <div className="flex items-center justify-center -space-x-2 mb-2">
                        <div className="w-10 h-10 rounded-full bg-red-500 opacity-50"></div>
                        <div className="w-10 h-10 rounded-full bg-blue-500 opacity-50"></div>
                     </div>
                     <span className="text-sm text-slate-300">플레이어 충돌 금지</span>
                  </div>
               </div>
              <h3 className="text-xl font-bold text-white mb-2">위험 요소 주의</h3>
              <p className="text-slate-300">
                1. 바닥에 생성되는 <span className="text-red-400">위험 구역</span>을 피하세요.<br/>
                2. 플레이어끼리 부딪히면 <span className="text-yellow-400 font-bold">둘 다 기절</span>합니다. 간격을 유지하세요!
              </p>
            </div>
          )}

          {/* SLIDE 4: Controls */}
          {tutorialStep === 3 && (
            <div className="text-center animate-in fade-in slide-in-from-right-4 duration-300">
               <div className="grid grid-cols-2 gap-8 mb-6">
                <div className="bg-slate-950 p-4 rounded-xl border border-red-900/30">
                  <h3 className="text-red-500 font-bold text-lg mb-2">P1 (RED)</h3>
                  <div className="grid grid-cols-3 gap-1 max-w-[120px] mx-auto">
                    <div className="col-start-2 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">W</div>
                    <div className="col-start-1 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">A</div>
                    <div className="col-start-2 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">S</div>
                    <div className="col-start-3 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">D</div>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-blue-900/30">
                  <h3 className="text-blue-500 font-bold text-lg mb-2">P2 (BLUE)</h3>
                  <div className="grid grid-cols-3 gap-1 max-w-[120px] mx-auto">
                    <div className="col-start-2 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">↑</div>
                    <div className="col-start-1 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">←</div>
                    <div className="col-start-2 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">↓</div>
                    <div className="col-start-3 w-10 h-10 border border-slate-600 rounded bg-slate-800 flex items-center justify-center text-slate-400">→</div>
                  </div>
                </div>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">준비 되셨습니까?</h3>
              <p className="text-slate-300">
                파트너와 호흡을 맞출 준비가 되었다면 작전을 시작하십시오.
              </p>
            </div>
          )}

          <div className="flex justify-between mt-8">
            <Button 
              variant="secondary" 
              onClick={() => {
                if(tutorialStep > 0) setTutorialStep(prev => prev - 1);
                else setGameState(GameState.MENU);
              }}
              className="px-6"
            >
              {tutorialStep === 0 ? "나가기" : "이전"}
            </Button>
            
            <Button onClick={nextTutorialStep} className="px-8 bg-lime-600 hover:bg-lime-500">
              {tutorialStep === 3 ? "실전 투입!" : "다음 >"}
            </Button>
          </div>
        </div>
      )}

      {/* GAMEPLAY HUD */}
      {gameState === GameState.PLAYING && (
        <div className="relative">
          {/* HUD Overlay */}
          <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start pointer-events-none z-10">
            {/* Left Score Panel */}
            <div className="bg-slate-900/80 backdrop-blur-sm border border-slate-700 text-white px-5 py-3 rounded-lg shadow-lg flex flex-col items-start">
              <span className="text-xs text-slate-400 font-bold tracking-widest">KILLS</span>
              <span className="text-3xl font-mono font-bold text-lime-400">{hudScore}</span>
            </div>
            
            {/* Center Timer */}
            <div className={`px-8 py-2 rounded-xl border-2 font-mono text-4xl font-black shadow-2xl backdrop-blur-md ${hudTime > 240 ? 'bg-red-900/80 border-red-500 text-red-100 animate-pulse' : 'bg-slate-900/80 border-slate-600 text-white'}`}>
              {formatTime(GAME_DURATION_SEC - hudTime)}
            </div>

            {/* Right Info Panel */}
             <div className="bg-slate-900/80 backdrop-blur-sm border border-slate-700 text-white px-5 py-3 rounded-lg shadow-lg flex flex-col items-end">
               <div className="flex gap-4">
                 <div className="text-right">
                    <span className="block text-xs text-red-400 font-bold">P1 (RED)</span>
                    <span className="text-xs text-slate-500">WASD</span>
                 </div>
                 <div className="w-px bg-slate-700 h-8 mx-1"></div>
                 <div className="text-right">
                    <span className="block text-xs text-blue-400 font-bold">P2 (BLUE)</span>
                    <span className="text-xs text-slate-500">방향키</span>
                 </div>
               </div>
            </div>
          </div>

          <GameCanvas 
            onGameOver={handleGameOver}
            onVictory={handleVictory}
            onUpdateHUD={handleUpdateHUD}
          />

          <div className="absolute bottom-4 left-0 w-full text-center pointer-events-none">
             <p className="text-slate-500 text-sm opacity-50 font-bold drop-shadow-md">
               <span className="text-red-400">RED 좀비는 RED가 처치</span> | <span className="text-blue-400">BLUE 좀비는 BLUE가 처치</span>
             </p>
          </div>
        </div>
      )}

      {/* GAME OVER / VICTORY SCREEN */}
      {(gameState === GameState.GAME_OVER || gameState === GameState.VICTORY) && (
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl text-center animate-in fade-in zoom-in duration-300">
          <div className="mb-6">
            {gameState === GameState.VICTORY ? (
              <h2 className="text-5xl font-black text-green-500 mb-2 tracking-tight drop-shadow-lg">작전 성공</h2>
            ) : (
              <h2 className="text-5xl font-black text-red-600 mb-2 tracking-tight drop-shadow-lg">작전 실패</h2>
            )}
            <p className="text-slate-400">
              {gameState === GameState.VICTORY ? "모든 좀비 웨이브를 막아내고 생존했습니다!" : "방어선이 뚫렸습니다. 다시 도전하세요!"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-500 uppercase block">생존 시간</span>
              <span className="text-2xl font-mono text-white">{formatTime(survivalTime)}</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-500 uppercase block">처치 점수</span>
              <span className="text-2xl font-mono text-lime-400">{finalScore}</span>
            </div>
          </div>

          <Button onClick={saveScore} variant={gameState === GameState.VICTORY ? 'primary' : 'danger'} className="w-full">
            메인 메뉴로
          </Button>
        </div>
      )}
    </div>
  );
};

export default App;