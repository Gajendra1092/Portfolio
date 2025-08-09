import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- CSS Styles ---
// We are defining our styles here using a template literal.
// This makes the component self-contained.
const styles = `
  .app-container {
    background-color: #000;
    width: 100vw;
    height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 1rem;
    box-sizing: border-box;
  }

  .terminal {
    font-family: 'Share Tech Mono', monospace; /* Futuristic font */
    color: #fff;
    background-color: #0d0d0d;
    width: 100%;
    height: 100%;
    max-width: 800px;
    max-height: 600px;
    border-radius: 0.5rem;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1), 0 1px 3px rgba(0, 0, 0, 0.08);
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
  }

  /* New Terminal Header Styles */
  .terminal-header {
    background-color: #1a1a1a;
    padding: 0.5rem;
    border-top-left-radius: 0.5rem;
    border-top-right-radius: 0.5rem;
    display: flex;
    align-items: center;
    position: relative;
  }

  .terminal-buttons {
    display: flex;
  }

  .terminal-button {
    height: 12px;
    width: 12px;
    border-radius: 50%;
    margin-right: 0.5rem;
    border: 1px solid rgba(0,0,0,0.2);
  }

  .red { background-color: #ff5f56; }
  .yellow { background-color: #ffbd2e; }
  .green { background-color: #27c93f; }

  .terminal-title {
    color: #9d9d9d;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    font-size: 0.9em;
  }
  /* End of New Header Styles */

  .terminal-body {
    overflow-y: auto;
    flex-grow: 1;
    padding: 1rem;
    padding-right: 1.5rem; /* For scrollbar spacing */
  }

  /* Custom scrollbar for webkit browsers */
  .terminal-body::-webkit-scrollbar {
    width: 8px;
  }
  .terminal-body::-webkit-scrollbar-track {
    background: #1a1a1a;
  }
  .terminal-body::-webkit-scrollbar-thumb {
    background-color: #4a4a4a;
    border-radius: 4px;
    border: 2px solid #1a1a1a;
  }

  .history-input-line {
    display: flex;
  }

  .prompt {
    color: #60a5fa; /* Blue color for the prompt */
    white-space: nowrap;
    font-weight: bold; /* Make the prompt bold */
  }

  .history-input-content {
    flex: 1;
    margin-left: 0.5rem;
    color: #4ade80; /* Green color for past user input */
  }
  
  .output-line {
    color: #e5e7eb; /* White color for terminal output */
    white-space: pre-wrap; /* To respect spaces and line breaks */
    word-break: break-all;
  }

  .input-area {
    display: flex;
    align-items: center;
    margin-top: 0.5rem;
  }

  .terminal-input {
    background: transparent;
    border: none;
    color: #4ade80; /* Green color for current user input */
    width: 100%;
    margin-left: 0.5rem;
    font-family: 'Share Tech Mono', monospace; /* Futuristic font */
    font-size: 1em;
  }

  .terminal-input:focus {
    outline: none;
  }

  .terminal-input:disabled {
    cursor: not-allowed;
  }
`;

// --- Helper function to parse browser name ---
const getBrowserName = (userAgent) => {
    if ((userAgent.indexOf("Opera") || userAgent.indexOf('OPR')) !== -1) return 'Opera';
    if (userAgent.indexOf("Edg") !== -1) return 'Edge';
    if (userAgent.indexOf("Chrome") !== -1) return 'Chrome';
    if (userAgent.indexOf("Safari") !== -1) return 'Safari';
    if (userAgent.indexOf("Firefox") !== -1) return 'Firefox';
    if ((userAgent.indexOf("MSIE") !== -1) || (!!document.documentMode === true)) return 'Internet Explorer';
    return 'Unknown';
};


// --- Typing Effect Component (FIXED) ---
// This component renders text with a typing animation using a more robust setTimeout pattern.
const TypingEffect = ({ text, onFinished }) => {
    const [displayedText, setDisplayedText] = useState('');
    const typingSpeed = 20; // milliseconds per character

    useEffect(() => {
        // Guard against no text
        if (!text) {
            if (onFinished) onFinished();
            return;
        }

        // Use a ref to hold the timeout ID to ensure we can clear it correctly
        const timeoutIdRef = { current: null };

        const typeCharacter = (currentIndex) => {
            // Stop if we've typed the whole string
            if (currentIndex >= text.length) {
                if (onFinished) {
                    onFinished();
                }
                return;
            }

            // Set the displayed text to the substring up to the current character
            setDisplayedText(text.substring(0, currentIndex + 1));
            
            // Schedule the next character
            timeoutIdRef.current = setTimeout(() => {
                typeCharacter(currentIndex + 1);
            }, typingSpeed);
        };

        // Start the typing animation from the first character
        typeCharacter(0);

        // Cleanup function to clear the timeout when the component unmounts or dependencies change
        return () => {
            if (timeoutIdRef.current) {
                clearTimeout(timeoutIdRef.current);
            }
        };
    }, [text, onFinished]);

    return (
        <p 
            className="output-line"
            dangerouslySetInnerHTML={{ __html: displayedText.replace(/ /g, '&nbsp;') }}
        />
    );
};


// --- Main App Component ---
// This is the root component of your application.
export default function App() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
      <link href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap" rel="stylesheet" />
      <style>{styles}</style>
      <div className="app-container">
        <Terminal />
      </div>
    </>
  );
}

// --- Terminal Component ---
// This component simulates a terminal window.
const Terminal = () => {
  const [history, setHistory] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [outputQueue, setOutputQueue] = useState([]);

  const inputRef = useRef(null);
  const terminalBodyRef = useRef(null);

  const welcomeMessages = [
    { type: 'output', content: "Welcome to my interactive portfolio terminal!" },
    { type: 'output', content: "Type 'help' to see available commands." },
  ];

  // --- Command Definitions ---
  const commands = {
    help: {
      description: 'Shows this help message.',
      output: [
        { type: 'output', content: 'Available commands:' },
        { type: 'output', content: '-------------------' },
        { type: 'output', content: "help      - Shows this help message." },
        { type: 'output', content: "yourinfo  - Displays your system information." },
        { type: 'output', content: "about     - Displays information about me." },
        { type: 'output', content: "projects  - Lists my recent projects." },
        { type: 'output', content: "skills    - Shows my technical skills." },
        { type: 'output', content: "contact   - Provides my contact information." },
        { type: 'output', content: "clear     - Clears the terminal screen." },
      ]
    },
    yourinfo: {
        description: 'Displays your system information.',
        action: async () => {
            setOutputQueue(prev => [...prev, { type: 'output', content: 'Fetching system info...' }]);
            
            let ip = 'N/A';
            try {
                const response = await fetch('https://api.ipify.org?format=json');
                const data = await response.json();
                ip = data.ip;
            } catch (error) {
                console.error("Could not fetch IP address:", error);
                ip = 'Could not fetch';
            }

            const userAgent = navigator.userAgent;
            const browserName = getBrowserName(userAgent);
            const screenRes = `${screen.width}x${screen.height}`;
            const lang = navigator.language;
            const onlineStatus = navigator.onLine ? 'Online' : 'Offline';

            const infoOutput = [
                { type: 'output', content: '--- System Information ---' },
                { type: 'output', content: `IP Address: ${ip}` },
                { type: 'output', content: `Browser:    ${browserName}` },
                { type: 'output', content: `Screen Res: ${screenRes}` },
                { type: 'output', content: `Language:   ${lang}` },
                { type: 'output', content: `Status:     ${onlineStatus}` },
                { type: 'output', content: `User Agent: ${userAgent}` },
                { type: 'output', content: '--------------------------' },
            ];
            
            setOutputQueue(prev => [...prev, ...infoOutput]);
        }
    },
    about: { output: [{ type: 'output', content: 'This is where the about section will go.' }] },
    projects: { output: [{ type: 'output', content: 'This is where the projects list will go.' }] },
    skills: { output: [{ type: 'output', content: 'This is where the skills list will go.' }] },
    contact: { output: [{ type: 'output', content: 'This is where the contact info will go.' }] },
    clear: { action: () => setHistory([]) },
  };

  // --- Event Handlers ---
  const handleInputChange = (e) => {
    setInput(e.target.value);
  };

  const handleInputSubmit = (e) => {
    if (e.key === 'Enter' && !isTyping) {
      const command = input.trim().toLowerCase();
      const newHistory = [...history, { type: 'input', content: command }];
      
      if (command) {
         setHistory(newHistory);
         const cmd = commands[command];
         if (cmd) {
            if (cmd.action) cmd.action();
            if (cmd.output) setOutputQueue(prev => [...prev, ...cmd.output]);
         } else {
            setOutputQueue(prev => [...prev, { type: 'output', content: `command not found: ${command}` }]);
         }
      } else {
         setHistory(newHistory);
      }
      setInput('');
    }
  };
  
  // --- Typing Logic ---
  const handleTypingFinished = useCallback(() => {
    setIsTyping(false);
  }, []);

  useEffect(() => {
    if (!isTyping && outputQueue.length > 0) {
      setIsTyping(true);
      const nextOutput = { ...outputQueue[0], isTyping: true };
      setHistory(prev => [...prev, nextOutput]);
      setOutputQueue(prev => prev.slice(1));
    }
  }, [isTyping, outputQueue]);

  // Initial welcome message typing effect
  useEffect(() => {
    setOutputQueue(welcomeMessages);
  }, []);

  // --- Effects ---
  // Focus the input when the component mounts or when typing finishes
  useEffect(() => {
    if (!isTyping) {
        inputRef.current?.focus();
    }
  }, [isTyping]);

  // Scroll to the bottom whenever the history changes
  useEffect(() => {
    terminalBodyRef.current?.scrollTo(0, terminalBodyRef.current.scrollHeight);
  }, [history]);

  // --- Render Logic ---
  const renderHistoryLine = (line, index) => {
    if (line.type === 'input') {
      return (
        <div key={index} className="history-input-line">
          <span className="prompt">user@portfolio:~$</span>
          <span className="history-input-content">{line.content}</span>
        </div>
      );
    }
    
    if (line.isTyping) {
        return <TypingEffect key={index} text={line.content} onFinished={handleTypingFinished} />;
    }

    return (
        <p 
            key={index} 
            className="output-line"
            dangerouslySetInnerHTML={{ __html: line.content.replace(/ /g, '&nbsp;') }}
        />
    );
  };

  return (
    <div
      className="terminal"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="terminal-header">
        <div className="terminal-buttons">
            <div className="terminal-button red"></div>
            <div className="terminal-button yellow"></div>
            <div className="terminal-button green"></div>
        </div>
        <div className="terminal-title">bash</div>
      </div>
      <div ref={terminalBodyRef} className="terminal-body">
        {history.map(renderHistoryLine)}
        {/* The input area is now rendered at the end of the history */}
        <div className="input-area">
            <span className="prompt">user@portfolio:~$</span>
            <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleInputSubmit}
            className="terminal-input"
            autoComplete="off"
            disabled={isTyping}
            />
        </div>
      </div>
    </div>
  );
};
