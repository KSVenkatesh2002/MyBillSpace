import PublicHeader from '@/components/PublicHeader';
import { CONFIG } from '@/lib/config';
import { Globe, Code2 } from 'lucide-react';

export const metadata = {
  title: `Developer & Creator | ${CONFIG.SITE_NAME}`,
  description: `Learn about Venkatesh K S, the developer and creator behind ${CONFIG.SITE_NAME}.`,
};

export default function CreatorPage() {
  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col font-sans">
      <PublicHeader />
      <main className="flex-1 max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8 w-full">
        
        <div className="text-center space-y-6 mb-16 relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-orange-600/10 blur-[80px] rounded-full pointer-events-none" />
          <h1 className="text-3xl md:text-5xl font-balmain font-light text-white relative z-10">
            Meet the <span className="bg-gradient-to-r from-orange-500 to-amber-500 bg-clip-text text-transparent font-medium">Creator</span>
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto relative z-10">
            The architect and developer behind {CONFIG.SITE_NAME}.
          </p>
        </div>

        <div className="bg-zinc-950/80 border border-zinc-900 rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-600/5 blur-[100px] rounded-full transition duration-700 group-hover:bg-amber-600/10" />
          
          <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
            {/* Avatar / Icon */}
            <div className="w-32 h-32 md:w-40 md:h-40 shrink-0 rounded-full bg-gradient-to-br from-zinc-900 to-black border-2 border-zinc-800 flex items-center justify-center p-1 shadow-[0_0_30px_rgba(234,88,12,0.15)] relative">
               <div className="absolute inset-0 rounded-full bg-gradient-to-br from-orange-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
               <Code2 className="w-16 h-16 text-zinc-500 group-hover:text-orange-400 transition-colors duration-500" />
            </div>

            {/* Info */}
            <div className="text-center md:text-left space-y-4 flex-1">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">Venkatesh K S</h2>
                <p className="text-sm md:text-base font-medium text-orange-400 uppercase tracking-widest">Full-Stack Developer</p>
              </div>
              
              <p className="text-zinc-400 leading-relaxed max-w-xl text-sm md:text-base">
                Passionate about building scalable, high-performance web applications and delivering seamless user experiences. Engineered {CONFIG.SITE_NAME} to streamline task and time management for professional workflows.
              </p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-4">
                <a 
                  href="https://venkatesh-k-s.vercel.app/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600/10 text-orange-500 hover:bg-orange-600 hover:text-white border border-orange-500/20 hover:border-orange-500 font-semibold text-sm transition-all duration-300 shadow-lg shadow-orange-900/20"
                >
                  <Globe className="w-4 h-4" />
                  <span>Portfolio</span>
                </a>
                
                <a 
                  href="https://github.com/KSVenkatesh2002" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white border border-zinc-800 hover:border-zinc-700 font-semibold text-sm transition-all duration-300 shadow-lg shadow-black/50"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
                  <span>GitHub</span>
                </a>

                <a 
                  href="https://www.linkedin.com/in/venkatesh-k-s/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-zinc-300 hover:bg-[#0A66C2] hover:text-white border border-zinc-800 hover:border-[#0A66C2] font-semibold text-sm transition-all duration-300 shadow-lg shadow-black/50"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
                  <span>LinkedIn</span>
                </a>
              </div>
            </div>
          </div>
        </div>

      </main>
      
      <footer className="border-t border-zinc-900 bg-zinc-950/40 py-8 text-center text-xs text-zinc-550 mt-auto">
        <p>&copy; {new Date().getFullYear()} {CONFIG.SITE_NAME}. All rights reserved.</p>
      </footer>
    </div>
  );
}
