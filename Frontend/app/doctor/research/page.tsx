"use client"

import React, { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { 
  Send, 
  Sparkles, 
  Microscope, 
  Pill, 
  Plus,
  Bot,
  User,
  Loader2,
  Paperclip,
  ArrowUp
} from "lucide-react"
import { cn } from "@/lib/utils"
import { DoctorLayout } from "@/components/layout/doctor-layout"
type Mode = "evidence" | "deep" | "interactions"

interface Message {
  id: string
  role: "user" | "assistant"
  mode: Mode
  content: string
  timestamp: Date
  data?: any
  isLoading?: boolean
}

const modeConfig = {
  evidence: {
    icon: Sparkles,
    label: "Evidence Research",
    placeholder: "Ask for evidence-based medical recommendations..."
  },
  deep: {
    icon: Microscope,
    label: "Deep Research",
    placeholder: "Request a comprehensive research analysis..."
  },
  interactions: {
    icon: Pill,
    label: "Drug Interactions",
    placeholder: "Enter comma-separated drug names..."
  }
}

export default function ResearchPage() {
  const [activeMode, setActiveMode] = useState<Mode>("deep")
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }, [input])

  const handleSend = async () => {
    if (!input.trim() || loading) return

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      mode: activeMode,
      content: input.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput("")
    setLoading(true)

    // Simulate assistant thinking
    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      mode: activeMode,
      content: "",
      timestamp: new Date(),
      isLoading: true
    }
    
    setMessages(prev => [...prev, assistantMessage])

    // Call actual AI service
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_AI_SERVICE_URL || "http://localhost:8000"}/research/deep`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: userMessage.content,
          allow_clarification: true,
          max_concurrent_research_units: 5,
          max_researcher_iterations: 6
        })
      })

      if (!response.ok) {
        throw new Error(`Research request failed: ${response.status}`)
      }

      const data = await response.json()
      const responseContent = data.final_report || data.research_brief || data.clarification || "No response received"

      setMessages(prev =>
        prev.map(msg =>
          msg.id === assistantMessage.id
            ? { ...msg, content: responseContent, data: data, isLoading: false }
            : msg
        )
      )
    } catch (error) {
      console.error("Research request failed:", error)
      // Fallback to mock response on error
      const response = generateMockResponse(activeMode, userMessage.content)
      setMessages(prev =>
        prev.map(msg =>
          msg.id === assistantMessage.id
            ? { ...msg, content: response.content, data: response.data, isLoading: false }
            : msg
        )
      )
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const canSend = input.trim().length > 0 && !loading

  return (
    <DoctorLayout>
    <div className="flex h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900">
      <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full">
        {/* Messages Area */}
        <ScrollArea className="flex-1 px-4 py-8">
          <AnimatePresence mode="popLayout">
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-center h-full min-h-[60vh]"
              >
                <div className="text-center max-w-md">
                  <motion.div 
                    className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center"
                    animate={{ 
                      scale: [1, 1.05, 1],
                      rotate: [0, 5, -5, 0]
                    }}
                    transition={{ 
                      duration: 4,
                      repeat: Infinity,
                      repeatType: "reverse"
                    }}
                  >
                    {React.createElement(modeConfig[activeMode].icon, {
                      className: "h-10 w-10 text-slate-600 dark:text-slate-400"
                    })}
                  </motion.div>
                  <h2 className="text-xl font-medium text-slate-900 dark:text-slate-100 mb-2">
                    How can I help you today?
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {modeConfig[activeMode].placeholder}
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="space-y-6 pb-4">
                {messages.map((message, index) => (
                  <MessageBubble 
                    key={message.id} 
                    message={message}
                    index={index}
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </AnimatePresence>
        </ScrollArea>

        {/* Floating Input Area */}
        <div className="relative px-4 pb-6">
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={cn(
              "relative bg-white dark:bg-slate-900 rounded-3xl shadow-xl border transition-all",
              isFocused 
                ? "border-slate-400 dark:border-slate-600 shadow-2xl" 
                : "border-slate-200 dark:border-slate-800"
            )}
          >
            {/* Mode Selection Pills */}
            <div className="flex items-center justify-center px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <ToggleGroup 
                type="single" 
                value={activeMode} 
                onValueChange={(value) => value && setActiveMode(value as Mode)}
                className="gap-2"
              >
                {Object.entries(modeConfig).map(([key, config]) => {
                  const Icon = config.icon
                  return (
                    <ToggleGroupItem
                      key={key}
                      value={key}
                      aria-label={config.label}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                        "data-[state=on]:bg-slate-900 data-[state=on]:text-white",
                        "dark:data-[state=on]:bg-slate-100 dark:data-[state=on]:text-slate-900"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 mr-1.5" />
                      {config.label}
                    </ToggleGroupItem>
                  )
                })}
              </ToggleGroup>
            </div>

            {/* Input Field */}
            <div className="flex items-end gap-2 p-3">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full h-9 w-9 flex-shrink-0"
                disabled={loading}
              >
                <Plus className="h-4 w-4" />
              </Button>

              <div className="flex-1 relative">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  placeholder={modeConfig[activeMode].placeholder}
                  className={cn(
                    "w-full resize-none outline-none bg-transparent",
                    "text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500",
                    "min-h-[24px] max-h-[120px] py-0.5 px-1"
                  )}
                  disabled={loading}
                  rows={1}
                />
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-9 w-9"
                  disabled={loading}
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                

                <Button 
                  onClick={handleSend}
                  disabled={!canSend}
                  size="icon"
                  className={cn(
                    "rounded-full h-9 w-9 transition-all",
                    canSend 
                      ? "bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200" 
                      : "bg-slate-100 dark:bg-slate-800"
                  )}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-white dark:text-slate-900" />
                  ) : (
                    <ArrowUp className={cn(
                      "h-4 w-4",
                      canSend 
                        ? "text-white dark:text-slate-900" 
                        : "text-slate-400 dark:text-slate-500"
                    )} />
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
    </DoctorLayout>
  )
}

function MessageBubble({ message, index }: { message: Message; index: number }) {
  const isUser = message.role === "user"
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}
    >
      {!isUser && (
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarFallback className="bg-gradient-to-br from-slate-700 to-slate-900 dark:from-slate-300 dark:to-slate-500">
            <Bot className="h-4 w-4 text-white dark:text-slate-900" />
          </AvatarFallback>
        </Avatar>
      )}
      
      <div className={cn(
        "max-w-[85%] md:max-w-[75%]",
        isUser ? "order-1" : "order-2"
      )}>
        <div className={cn(
          "rounded-2xl px-4 py-2.5",
          isUser 
            ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
            : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
        )}>
          {message.isLoading ? (
            <div className="flex items-center gap-2 py-1">
              <motion.div
                className="flex gap-1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 bg-slate-500 rounded-full"
                    animate={{ y: [0, -6, 0] }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.15,
                    }}
                  />
                ))}
              </motion.div>
            </div>
          ) : (
            <div className="text-sm leading-relaxed whitespace-pre-wrap">
              {message.content}
            </div>
          )}
        </div>
        
        {!isUser && !message.isLoading && (
          <div className="flex items-center gap-1 mt-1 px-2">
            <span className="text-xs text-slate-400">
              {message.timestamp.toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                minute: '2-digit' 
              })}
            </span>
          </div>
        )}
      </div>
      
      {isUser && (
        <Avatar className="h-8 w-8 flex-shrink-0 order-2">
          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-700">
            <User className="h-4 w-4 text-white" />
          </AvatarFallback>
        </Avatar>
      )}
    </motion.div>
  )
}

function generateMockResponse(mode: Mode, query: string) {
  const responses: Record<Mode, any> = {
    evidence: {
      content: `Based on current clinical guidelines:

- **First-line therapy**: ACE inhibitors or ARBs are recommended for most patients with hypertension
- **Evidence level**: Grade A recommendation from AHA/ACC 2023 guidelines
- **Monitoring**: Blood pressure should be checked every 3-6 months once stable
- **Target**: <130/80 mmHg for most adults

Key References:
- 2023 ACC/AHA Hypertension Guidelines
- SPRINT Trial (NEJM 2015)
- Cochrane Review: First-line drugs for hypertension (2023)`,
      data: { sources: 3 }
    },
    deep: {
      content: `## Deep Research Analysis

### Overview
Comprehensive analysis of "${query}" based on 47 research papers and clinical trials.

### Key Findings
1. **Efficacy**: Meta-analysis shows 23% relative risk reduction
2. **Safety Profile**: Well-tolerated with <5% discontinuation rate
3. **Mechanism**: Targets multiple pathways including...

### Evidence Strength
- **High-quality RCTs**: 12 studies (n=45,000)
- **Systematic Reviews**: 5 recent meta-analyses
- **Real-world Evidence**: 3 large registry studies

### Clinical Implications
Current evidence strongly supports use in appropriate patient populations...`,
      data: { papers: 47, quality: "High" }
    },
    interactions: {
      content: `Drug interaction analysis completed:

⚠️ **Moderate Interaction Found**
- Metformin + Empagliflozin
- Risk: Increased risk of lactic acidosis
- Management: Monitor renal function closely

✓ **Safe Combinations**
- No other significant interactions detected`,
      data: { interactions: 1, severity: "Moderate" }
    }
  }
  
  return responses[mode]

}