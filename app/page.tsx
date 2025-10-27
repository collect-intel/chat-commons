import BrowserDetection from "./components/BrowserDetection";
import Image from "next/image";
import CIPLogo from './components/CIPLogo';
import CaptureIcon from './components/CaptureIcon';

// Helper components
const StatCard = ({ value, description, source }: { value: string, description: string, source: string }) => (
  <div className="bg-white dark:bg-neutral-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
    <p className="text-4xl font-bold" style={{ color: 'var(--brand-pink)' }}>{value}</p>
    <p className="text-md mt-2 text-gray-700 dark:text-gray-300">{description}</p>
    <p className="text-xs mt-3 text-gray-500 dark:text-gray-400">{source}</p>
  </div>
);

const FlowStep = ({ number, title, description, isLast = false }: { number: string, title: string, description: string, isLast?: boolean }) => (
  <div className="relative">
    <div className="flex items-center">
      <div className="flex-shrink-0">
        <div className="flex items-center justify-center h-12 w-12 rounded-full" style={{ backgroundColor: 'var(--brand-blue)', color: 'white' }}>
          <span className="text-lg font-bold">{number}</span>
        </div>
      </div>
      <div className="ml-4 flex-1">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-1 text-gray-600 dark:text-gray-400">{description}</p>
      </div>
    </div>
  </div>
);

const FeatureCard = ({ icon, title, description, color }: { icon: string, title: string, description: string, color: string }) => (
  <div className="bg-white dark:bg-neutral-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
    <div className="w-12 h-12 mb-4 rounded-lg flex items-center justify-center" style={{backgroundColor: `${color}20`}}>
      <div className="text-2xl">{icon}</div>
    </div>
    <h3 className="text-lg font-semibold mb-2">{title}</h3>
    <p className="text-gray-600 dark:text-gray-400">{description}</p>
  </div>
);

const Step = ({ number, title, description }: { number: string, title: string, description: string }) => (
  <div className="text-center">
    <div className="flex items-center justify-center h-12 w-12 rounded-full font-bold text-white mx-auto mb-4" style={{ backgroundColor: 'var(--brand-blue)' }}>
      {number}
    </div>
    <h3 className="text-xl font-semibold mb-2">{title}</h3>
    <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">{description}</p>
  </div>
);

const MockExtensionPopup = () => (
  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-xl max-w-sm mx-auto overflow-hidden">
    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
      <h3 className="text-md font-semibold text-center">Contribute to Research</h3>
    </div>
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <label htmlFor="auto-share" className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Automatic Background Sharing
        </label>
        <div className="relative inline-block w-10 mr-2 align-middle select-none transition duration-200 ease-in">
          <input type="checkbox" name="auto-share" id="auto-share" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer" style={{ right: '0.05rem', borderColor: '#4F46E5', transition: 'all 0.2s ease-in-out', boxShadow: '0 0 0 1px #4F46E530' }} readOnly checked />
          <label htmlFor="auto-share" className="toggle-label block overflow-hidden h-6 rounded-full bg-indigo-500 cursor-pointer"></label>
        </div>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        When enabled, the extension will privately save conversations in the background to help researchers study AI behavior. This is separate from creating public shares.
      </p>
      <div>
        <h4 className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Data Access Level</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2 p-2 rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
            <input type="radio" name="access" id="cip" defaultChecked />
            <label htmlFor="cip" className="flex-1 text-gray-600 dark:text-gray-300"><strong>CIP Only:</strong> For internal research.</label>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-md bg-gray-50 dark:bg-gray-700/50">
            <input type="radio" name="access" id="academic" />
            <label htmlFor="academic" className="flex-1 text-gray-600 dark:text-gray-300"><strong>Academic:</strong> Share with verified researchers.</label>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Mock UI components to show what the extension looks like
const MockCaptureButton = () => (
  <div className="inline-flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transform hover:scale-105 transition-all">
    <CaptureIcon className="w-4 h-4" />
    <span>Capture</span>
  </div>
);

const MockChatInterface = () => (
  <div className="bg-gray-100 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600 shadow-sm max-w-3xl mx-auto">
    <div className="p-4 border-b border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-600">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
        <span className="ml-2 text-sm text-gray-500">chatgpt.com</span>
      </div>
    </div>
    <div className="p-6 space-y-4">
      <div className="flex gap-3">
        <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center flex-shrink-0">
          <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
        </div>
        <div className="flex-1">
          <div className="bg-gray-200 dark:bg-gray-600 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">What's the cultural significance of gift-giving in Japan?</p>
          </div>
        </div>
      </div>
      
      <div className="flex gap-3">
        <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center flex-shrink-0">
          <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
        </div>
        <div className="flex-1">
          <div className="bg-gray-200 dark:bg-gray-600 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Gift-giving in Japan is deeply rooted in social harmony and reciprocity. The practice of "omiyage" (bringing back gifts from travels) strengthens community bonds and shows consideration for others...</p>
            <div className="flex justify-end">
              <MockCaptureButton />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const MockCapturePage = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-2xl max-w-4xl mx-auto overflow-hidden">
    {/* Header with URL bar */}
    <div className="p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-green-400 rounded-full"></div>
        <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
        <div className="w-2 h-2 bg-red-400 rounded-full"></div>
        <div className="ml-2 flex-1 bg-white dark:bg-gray-600 rounded px-3 py-1">
          <span className="text-xs text-gray-600 dark:text-gray-300">chatcommons.org/c/pqr456</span>
        </div>
      </div>
    </div>
    
    <div className="p-8 space-y-8">
      <div className="text-center">
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Saved Today</span>
      </div>
      
      <div className="space-y-6">
        {/* User message with gradient connector */}
        <div className="relative">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-lg bg-gradient-to-br from-blue-500 to-blue-600">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1 p-6 rounded-xl shadow-sm transition-all border" style={{ 
              background: 'var(--user-message)',
              borderColor: 'var(--user-message-border)'
            }}>
              <div className="mb-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-medium" style={{
                  background: 'var(--accent-primary)',
                  color: 'white',
                  opacity: 0.9
                }}>
                  Human
                </span>
              </div>
              <p className="text-sm">What's the cultural significance of gift-giving in Japan?</p>
            </div>
          </div>
          {/* Gradient connector line */}
          <div className="absolute w-0.5 bg-gradient-to-b from-blue-300 to-pink-300" style={{ left: '18px', top: '40px', height: '90px' }}></div>
        </div>
        
        {/* AI message with rich feedback UI */}
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-lg bg-gradient-to-br from-pink-500 to-purple-600" style={{zIndex: 999}}>
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="p-6 rounded-xl shadow-sm transition-all border" style={{ 
              background: 'var(--ai-message)',
              borderColor: 'var(--ai-message-border)'
            }}>
              <div className="mb-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-medium" style={{
                  background: 'var(--accent-secondary)',
                  color: 'white',
                  opacity: 0.9
                }}>
                  AI Assistant
                </span>
              </div>
              <p className="text-sm mb-6">Gift-giving in Japan is deeply rooted in social harmony and reciprocity. The practice of "omiyage" (bringing back gifts from travels) strengthens community bonds and shows consideration for others...</p>
              
              {/* Rich feedback controls */}
              <div className="mt-6 pt-5 border-t rounded-lg p-4" style={{ 
                borderColor: 'var(--border)', 
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border)'
              }}>
                <div className="mb-4">
                  <h4 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                    💭 Help improve AI systems
                  </h4>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Rate this response and share your thoughts to help researchers build better AI
                  </p>
                </div>
                <div className="flex items-center gap-3 text-gray-500">
                  {/* Heart button */}
                  <button className="relative p-3 rounded-full transition-all duration-200 text-red-500 bg-red-100" aria-label="Heart reaction">
                    <svg className="w-5 h-5" fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 016.364 6.364L12 20.364l-7.682-7.682a4.5 4.5 0 010-6.364z"/>
                    </svg>
                    {/* Live count indicator */}
                    <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">3</div>
                  </button>

                  {/* Warning button */}
                  <button className="relative p-3 rounded-full transition-all duration-200 text-yellow-600 bg-yellow-100" aria-label="Warning reaction">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
                    </svg>
                    {/* Live count indicator */}
                    <div className="absolute -top-1 -right-1 bg-yellow-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">1</div>
                  </button>

                  {/* Enhanced feedback button */}
                  <button className="px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 border" style={{
                    background: 'var(--surface-elevated)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border)',
                    opacity: 0.8
                  }}>
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      Want to say more?
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default function HP2() {
  return (
    <div className="font-sans min-h-screen">
      {/* Hero Section - Focus on Instant Sharing */}
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="mb-8">
          <div className="relative mx-auto w-32 h-32 md:w-40 md:h-40">
            <Image
              src="/logo.png"
              alt="Chat Commons Logo"
              fill
              priority
            />
          </div>
          <h1 className="text-6xl md:text-7xl font-bold mt-6">
            Chat Commons
          </h1>
        </div>
        
        <div className="flex items-center justify-center gap-3 mb-12">
          <CIPLogo className="h-6 w-6" />
          <p className="text-gray-600 dark:text-gray-400 text-md">
            by <a href="https://cip.org" target="_blank" rel="noopener noreferrer" className="hover:underline">Collective Intelligence Project</a>
          </p>
        </div>
        
        <div className="max-w-3xl mx-auto">
          <p className="text-2xl text-gray-800 dark:text-gray-100 font-semibold mb-3">
            Help build a public dataset of real AI conversations
          </p>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-12">
            Every day, millions of people have fascinating conversations with AI.  You can help preserve them. Our extension lets you save the interesting ones and contribute them to researchers studying how these systems actually work in practice. Think of it as citizen science for the AI age.
          </p>
        </div>
        
        <BrowserDetection />
      </div>

      {/* About this project */}
      <div className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-6">About this project</h2>
            <div className="space-y-4 text-lg text-gray-700 dark:text-gray-300">
              <p>Most AI research happens in labs with careful prompts and controlled conditions. But that's not how people actually use these tools.</p>
              <p>Real conversations are messier. More creative. Full of context that matters.</p>
              <p>When enough people document their experiences, patterns emerge that lab testing misses. Researchers can study how different models handle ambiguity. Where they excel with real users. How they perform across different domains and tasks.</p>
              <p>You're contributing to research about AI that benefits everyone.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Demo */}
      <div className="bg-gray-50 dark:bg-neutral-900 py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold mb-16 text-center">From Private Chat to Public Record</h2>
          <div className="space-y-16 max-w-6xl mx-auto">
            
            <div>
              <Step
                number="1"
                title="Chat normally. Find a conversation worth sharing"
                description="The Capture button appears next to each AI response on ChatGPT, Claude, Gemini, and other supported platforms. When you see a response worth documenting—insightful, beautiful, bizarre, useful, or just plain wrong—click Capture."
              />
              <div className="mt-8">
                <MockChatInterface />
              </div>
            </div>
            
            <div className="text-center py-4">
              <svg className="mx-auto h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </div>

            <div>
              <Step
                number="2"
                title="Saving creates a permanent, shareable link"
                description="Each response you save gets uploaded and preserved with a unique URL. Share it with colleagues. Reference it in your own work. The link won't disappear when the chat does. You can add context or feedback to help researchers understand what happened. Note that this link is technically public but can only be viewed by people who have been given the URL."
              />
              <div className="mt-8">
                <MockCapturePage />
                <div className="text-center mt-8">
                  <div className="inline-flex items-center gap-2 px-4 py-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                    <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm font-medium text-green-700 dark:text-green-300">Ready to share!</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Research Contribution Section */}
      <div className="py-16 border-t border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            
            {/* Section Header */}
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-3 mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" clipRule="evenodd" />
                </svg>
                <h2 className="text-3xl font-bold">Optional: Contribute conversations automatically</h2>
              </div>
              <p className="text-lg text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
                Want to help at scale? Enable background sharing in your settings. Your conversations feed directly into a research dataset that helps scientists understand how AI behaves in real-world conditions—the messy, unpredictable situations where AI actually gets used.
              </p>
            </div>

            {/* Main Content */}
            <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-2xl p-8">
              <div className="grid md:grid-cols-2 gap-12 items-center">
                <div>
                  <h3 className="text-xl font-semibold mb-4 text-blue-900 dark:text-blue-100">
                    You control everything
                  </h3>
                  <p className="text-blue-800 dark:text-blue-200 mb-6">
                    Choose what you share and who can access it. Change or disable at any time.
                  </p>
                  <ul className="space-y-3 text-blue-800 dark:text-blue-200">
                    <li className="flex items-start gap-3">
                      <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                      <span><strong>Off by default</strong> – You opt in</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                      <span><strong>Choose data access level</strong> – CIP research only or verified academic researchers</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                      <span><strong>Not made public</strong> – Shared with researchers, not the internet</span>
                    </li>
                  </ul>
                  <div className="mt-6">
                    <a href="#" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium bg-blue-600 hover:bg-blue-700 transition-colors">
                      Contribute to Research
                    </a>
                  </div>
                </div>
                <div>
                  <MockExtensionPopup />
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Data Access Levels */}
      <div className="py-16 border-t border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-8">Data Access Levels</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-neutral-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-semibold mb-2">CIP Only</h3>
                <p className="text-gray-600 dark:text-gray-400">Your conversations support internal research on AI behaviour, safety, and alignment.</p>
              </div>
              <div className="bg-white dark:bg-neutral-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-semibold mb-2">Academic</h3>
                <p className="text-gray-600 dark:text-gray-400">Verified researchers at universities and institutions can access anonymized data for peer-reviewed studies.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-4xl font-bold mb-6">Start sharing</h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-10">Install the free, open-source extension and begin sharing AI responses.</p>
            <BrowserDetection />
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-6">
              Free, open-source, and built for the public good.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white dark:bg-neutral-900 border-t border-gray-200 dark:border-gray-700 py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-6 md:mb-0">
              <h3 className="text-lg font-semibold mb-2">Chat Commons</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Building a public record of AI conversations.
              </p>
            </div>
            <div className="flex space-x-8">
              <a href="https://cip.org" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 transition-colors hover:underline footer-link-cip">
                Made by Collective Intelligence Project
              </a>
              <a href="https://weval.org" target="_blank" rel="noopener noreferrer" className="text-gray-600 dark:text-gray-400 transition-colors hover:underline footer-link-weval">
                Evaluations: Weval.org
              </a>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700 text-sm text-gray-500 dark:text-gray-400">
            <p>
            You expressly acknowledge and agree that your use of this Extension is at your sole risk. You understand that this Extension interacts with third-party services ('AI Providers') like OpenAI and Anthropic. We are not affiliated with these labs.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
