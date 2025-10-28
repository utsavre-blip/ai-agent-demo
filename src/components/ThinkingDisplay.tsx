"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { 
  ChevronDown, 
  Globe,
  Search,
  MessageSquare,
  Loader2
} from "lucide-react";
import { ThinkingStep, ToolCall } from "@/lib/streaming-agent";
import { ToolResult } from "@/lib/agent-tools";

interface ThinkingDisplayProps {
  thinking: ThinkingStep[];
  toolCalls: Array<{ call: ToolCall; result: ToolResult }>;
  isActive?: boolean;
  className?: string;
}

export function ThinkingDisplay({ thinking, toolCalls, isActive = false, className }: ThinkingDisplayProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [visibleSteps, setVisibleSteps] = useState<number>(0);

  // Simulate real-time thinking steps appearing
  useEffect(() => {
    if (isActive && thinking.length > 0) {
      setVisibleSteps(0);
      const interval = setInterval(() => {
        setVisibleSteps(prev => {
          if (prev >= thinking.length) {
            clearInterval(interval);
            return prev;
          }
          return prev + 1;
        });
      }, 1200); // Show each step after 1.2s

      return () => clearInterval(interval);
    } else {
      setVisibleSteps(thinking.length);
    }
  }, [thinking, isActive]);

  const getStepIcon = (step: ThinkingStep, isCurrentStep: boolean) => {
    if (isCurrentStep) {
      return <Loader2 className="w-4 h-4 animate-spin text-gray-500" />;
    }

    // Map tool calls to specific icons
    if (step.metadata?.tool === 'query_logs') {
      return <Globe className="w-4 h-4 text-gray-600" />;
    }
    if (step.metadata?.tool === 'search_slack') {
      return <Search className="w-4 h-4 text-gray-600" />;
    }
    if (step.metadata?.tool === 'get_service_metrics') {
      return <MessageSquare className="w-4 h-4 text-gray-600" />;
    }

    return <Globe className="w-4 h-4 text-gray-600" />;
  };

  if (thinking.length === 0 && toolCalls.length === 0) {
    return null;
  }

  return (
    <div className={cn("", className)}>
      <div className="flex items-center gap-2 mb-4 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <span className="text-sm font-normal text-gray-700">Thinking</span>
        <ChevronDown className="w-4 h-4 text-gray-500" />
      </div>

      {isExpanded && (
        <div className="max-h-96 overflow-y-auto space-y-4 pr-2">
          {/* Initial thinking statement */}
          <div className="text-sm text-gray-700 leading-relaxed">
            To identify root causes of recurring critical errors, I need to think systematically about the observability signals and correlation patterns
          </div>

          {/* Text → Action → Text → Action Pattern */}
          {thinking.slice(0, visibleSteps).map((step, idx) => {
            const isCurrentStep = isActive && idx === visibleSteps - 1;
            
            return (
              <div key={idx}>
                {/* Action Step */}
                <div className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 bg-white mb-4">
                  {getStepIcon(step, isCurrentStep)}
                  <span className="text-sm text-gray-700 flex-1">
                    {step.content}
                  </span>
                  {isCurrentStep && (
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
                  )}
                </div>
                
                {/* Text after Action (only if not the current step) */}
                {!isCurrentStep && (
                  <div className="text-sm text-gray-700 mb-4 leading-relaxed">
                    To identify root causes of recurring critical errors, I need to think systematically about the observability signals and correlation patterns
                  </div>
                )}
              </div>
            );
          })}

          {/* Show loading for next action */}
          {isActive && visibleSteps < thinking.length && (
            <div className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 bg-white">
              <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
              <span className="text-sm text-gray-700">
                Planning next action...
              </span>
              <div className="w-4 h-4 border-2 border-gray-300 border-t-transparent rounded-full animate-spin ml-auto"></div>
            </div>
          )}

          {/* Final completion state */}
          {!isActive && thinking.length > 0 && (
            <div className="text-sm text-gray-700 leading-relaxed italic">
              Analysis complete. Synthesizing findings...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
