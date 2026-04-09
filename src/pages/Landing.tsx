import { useEffect, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { Cloud, Music, Lock, ArrowRight, Activity, Zap, CheckCircle2 } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup } from 'firebase/auth';

export const Landing = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const bubbleControls = useAnimationControls();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      // Auto redirect to /app will be handled by the router/auth listener in Root if needed,
      // or we can explicitly pushState here.
      window.history.pushState({}, '', '/app');
      window.dispatchEvent(new Event('popstate'));
    } catch (error) {
      console.error("Sign in failed", error);
    }
  };

  const handleGetStarted = () => {
    window.history.pushState({}, '', '/app');
    window.dispatchEvent(new Event('popstate'));
  };

  return (
    <div className="min-h-screen bg-[#18181b] text-white selection:bg-indigo-500/30 overflow-x-hidden font-sans">
      {/* Background Static Wave Layer */}
      <div 
        style={{ 
          backgroundImage: "url('https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Great_Wave_off_Kanagawa2.jpg/1200px-Great_Wave_off_Kanagawa2.jpg')",
          backgroundAttachment: 'fixed',
          backgroundSize: 'cover'
        }} 
        className="fixed inset-0 w-full h-full opacity-[0.08] pointer-events-none bg-center z-0" 
      />

      {/* Navigation */}
      <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 px-8 py-5 flex items-center justify-between ${isScrolled ? 'bg-[#181b33]/90 backdrop-blur-md border-b border-white/10 py-4' : 'bg-transparent'}`}>
        <div className="text-2xl font-light tracking-[0.3em] uppercase text-white/90 z-10 select-none">
          Echo
        </div>
        <div className="flex items-center gap-6 z-10">
          <button onClick={handleSignIn} className="text-sm font-medium text-white/70 hover:text-white transition-colors">
            Sign In {"->"}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-48 pb-32 px-8 z-10 flex flex-col items-center justify-center text-center min-h-[90vh]">
        {/* Decorative Floating Bubbles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden flex justify-center items-center">
          <motion.div 
            animate={{ y: [-20, 20, -20], x: [-10, 10, -10], rotate: [0, 5, -5, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl right-[20%] top-[20%]"
          />
          <motion.div 
            animate={{ y: [20, -20, 20], x: [10, -10, 10], rotate: [0, -5, 5, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl left-[15%] bottom-[10%]"
          />
          <motion.div 
            animate={{ y: [-15, 15, -15], scale: [1, 1.05, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="w-32 h-32 rounded-full border border-yellow-400/30 bg-yellow-400/5 shadow-[0_0_30px_rgba(250,204,21,0.2)] absolute top-[30%] left-[25%] backdrop-blur-sm hidden md:flex items-center justify-center"
          >
            <span className="text-white/40 text-xs font-mono">Prioritize</span>
          </motion.div>
          
          <motion.div 
            animate={{ y: [15, -15, 15], scale: [1, 1.1, 1] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="w-40 h-40 rounded-full border border-red-500/30 bg-red-500/5 shadow-[0_0_40px_rgba(239,68,68,0.2)] absolute bottom-[35%] right-[22%] backdrop-blur-sm hidden md:flex items-center justify-center"
          >
            <span className="text-white/40 text-xs font-mono">Focus</span>
          </motion.div>
        </div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-5xl md:text-7xl font-bold tracking-tight text-white mb-6 max-w-4xl leading-tight"
        >
          Declutter your mind, <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">one bubble at a time.</span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="text-xl text-white/50 mb-12 max-w-2xl font-light"
        >
          A meditative productivity space inspired by Japanese Zen and Anti-Gravity physics.
        </motion.p>

        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleGetStarted}
          className="group relative px-8 py-4 rounded-full bg-white text-black font-semibold text-lg overflow-hidden"
        >
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-indigo-400/30 to-emerald-400/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl" />
          <span className="relative flex items-center gap-2">
            Get Started <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </span>
        </motion.button>
      </section>

      {/* Feature Showcase Grid */}
      <section className="py-24 px-8 z-10 relative bg-black/40 border-y border-white/5 backdrop-blur-md">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-light text-white mb-4 tracking-wide"><span className="text-indigo-400 font-medium">The Tech</span> Behind the Calm</h2>
            <p className="text-white/40">Engineered to keep you in the flow state.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Physics Card */}
            <div className="glass-morphism rounded-3xl p-8 border border-white/10 bg-white/5 hover:bg-white/10 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center mb-6">
                <Activity className="w-6 h-6 text-indigo-400" />
              </div>
              <h3 className="text-xl font-medium text-white mb-3 tracking-wide">Anti-Gravity Physics</h3>
              <p className="text-white/50 text-sm leading-relaxed">
                Experience tasks that organically float and interact. Ditch the stress of rigid to-do lists and let your ideas bounce, merge, and flow naturally in a dynamic 2D sandbox.
              </p>
            </div>

            {/* Soundscapes Card */}
            <div className="glass-morphism rounded-3xl p-8 border border-white/10 bg-white/5 hover:bg-white/10 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mb-6">
                <Music className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="text-xl font-medium text-white mb-3 tracking-wide">Focus Harmonics</h3>
              <p className="text-white/50 text-sm leading-relaxed">
                Immersive, high-fidelity soundscapes wrap around your workflow. Switch instantly between Zen minimalism, Lo-Fi Vinyl warmth, and Nature ambiance to lock into your flow state.
              </p>
            </div>

            {/* Collaborative Card */}
            <div className="glass-morphism rounded-3xl p-8 border border-white/10 bg-white/5 hover:bg-white/10 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center mb-6">
                <Cloud className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-xl font-medium text-white mb-3 tracking-wide">Collaborative Universes</h3>
              <p className="text-white/50 text-sm leading-relaxed">
                Create and share synchronized spaces instantly via a 6-digit code. Work with teams globally in real-time, watching tasks bob and shift as everyone interacts simultaneously.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-32 px-8 z-10 relative">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-16 items-center">
          <div className="flex-1 space-y-12">
            <div>
              <h2 className="text-3xl font-light text-white mb-6">
                The <span className="text-emerald-400 font-medium">Why</span>
              </h2>
              <div className="space-y-8 mt-8">
                <div className="flex gap-4 items-start">
                  <div className="mt-1">
                    <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium mb-1">Visual Hierarchy Auras</h4>
                    <p className="text-white/50 text-sm leading-relaxed">Our intuitively color-coded Auras (Red, Yellow, Green) instantly map priorities across the workspace without needing to read a single word.</p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="mt-1">
                    <Cloud className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium mb-1">Cloud Sync Your Constellation</h4>
                    <p className="text-white/50 text-sm leading-relaxed">Sign in with Google, and your private tasks orbit the cloud. Move seamlessly from mobile to desktop, and your constellation of thoughts follows you everywhere.</p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="mt-1">
                    <Lock className="w-5 h-5 text-white/30" />
                  </div>
                  <div>
                    <h4 className="text-white font-medium mb-1">Total Privacy Control</h4>
                    <p className="text-white/50 text-sm leading-relaxed">Robust Firestore security ensures your private tasks remain sealed from shared workspaces. What's yours stays yours, isolated from the noise.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 w-full flex justify-center">
             {/* Visual Aesthetic Abstract Element - Faded Japanese Ink Wash style / App mockup alternative */}
             <div className="relative w-full aspect-square max-w-md">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-emerald-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
                <div className="absolute inset-4 rounded-3xl border border-white/10 bg-white/5 glass-morphism overflow-hidden flex flex-col shadow-2xl">
                   <div className="h-10 border-b border-white/10 flex items-center px-4 bg-white/5">
                      <div className="flex gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                        <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                        <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                      </div>
                   </div>
                   <div className="flex-1 relative overflow-hidden bg-[#18181b]/50">
                      <div className="absolute top-[20%] left-[30%] w-24 h-24 rounded-full bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center p-2 text-[10px] text-center text-white/80">Draft Launch Email</div>
                      <div className="absolute bottom-[30%] right-[20%] w-32 h-32 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center p-2 text-[10px] text-center text-white/80">Fix Production Bug</div>
                      <div className="absolute top-[50%] left-[10%] w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center p-2 text-[10px] text-center text-white/80">Read Tech News</div>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 text-center border-t border-white/10 z-10 relative bg-[#0a0a0a]/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-8">
          <h2 className="text-2xl font-light tracking-widest text-white/90 mb-8">
            JOIN THE CONSTELLATION
          </h2>
          <button 
            onClick={handleGetStarted}
            className="px-8 py-3 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white font-medium tracking-wide transition-colors mb-16 shadow-[0_0_20px_rgba(99,102,241,0.3)]"
          >
            Enter The Void
          </button>
          
          <div className="flex items-center justify-center gap-4 text-white/30 text-sm">
            <span>© 2026 Echo Systems</span>
            <span>•</span>
            <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> Anti-Gravity Powered</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
