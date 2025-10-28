"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Send, 
  Bot, 
  Brain, 
  MessageSquare, 
  Ticket,
  Zap,
  BarChart3,
  FileText
} from "lucide-react";
import { cn } from "@/lib/utils";
import { StreamingAgent, ThinkingStep, ToolCall } from "@/lib/streaming-agent";
import { ToolResult } from "@/lib/agent-tools";
import { ThinkingDisplay } from "@/components/ThinkingDisplay";

interface Message {
  id: string;
  type: "user" | "agent";
  content: string;
  timestamp: Date;
  thinking?: ThinkingStep[];
  toolCalls?: Array<{ call: ToolCall; result: ToolResult }>;
  confidence?: number;
  followUps?: string[];
  isStreaming?: boolean;
}

export function ObservabilityAgent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [streamingMessage, setStreamingMessage] = useState<Message | null>(null);
  const agent = useRef<StreamingAgent | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Initialize streaming agent
    agent.current = new StreamingAgent((update) => {
      if (update.type === 'thinking') {
        setStreamingMessage(prev => {
          if (!prev) return null;
          return {
            ...prev,
            thinking: [...(prev.thinking || []), update.data]
          };
        });
      } else if (update.type === 'tool_call') {
        // Tool call started - could add visual indicator
      } else if (update.type === 'result') {
        setStreamingMessage(prev => {
          if (!prev) return null;
          return {
            ...prev,
            toolCalls: [...(prev.toolCalls || []), update.data]
          };
        });
      } else if (update.type === 'complete') {
        const finalMessage: Message = {
          id: Date.now().toString(),
          type: "agent",
          content: update.data.response,
          timestamp: new Date(),
          thinking: update.data.thinking,
          toolCalls: update.data.toolCalls,
          confidence: update.data.confidence,
          followUps: [
            "Show me more details about this issue",
            "What's the business impact?",
            "How can we prevent this in the future?",
            "Who should be notified about this?"
          ]
        };
        
        setMessages(prev => [...prev, finalMessage]);
        setStreamingMessage(null);
        setIsLoading(false);
      }
    });

    // Add welcome message
    setMessages([{
      id: "welcome",
      type: "agent",
      content: "👋 Hi! I'm your **Cursor-style AI Observability Agent**. Watch me think, reason, and use tools in real-time!\n\n🧠 **My Capabilities:**\n- **Real-time thinking** with step-by-step reasoning\n- **Tool calling** to query logs, Slack, Linear, and metrics\n- **Streaming updates** showing my thought process\n- **Cursor-style UI** with progressive thinking display\n\n**Try asking me:**\n- \"Help me identify the root causes of recurring critical errors\"\n- \"Why is the payment API failing?\"\n- \"Analyze recent incident patterns\"\n- \"What's causing database timeouts?\"",
      timestamp: new Date(),
      followUps: [
        "Help me identify the root causes of recurring critical errors",
        "Why is the payment API failing?", 
        "Analyze recent incident patterns",
        "What's causing database timeouts?"
      ]
    }]);
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Initialize streaming message
      const initialStreamingMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "agent",
        content: "",
        timestamp: new Date(),
        thinking: [],
        toolCalls: [],
        isStreaming: true
      };
      
      setStreamingMessage(initialStreamingMessage);
      
      if (agent.current) {
        await agent.current.processQuery(input);
      }
    } catch {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "agent",
        content: "I apologize, but I encountered an error processing your request. Please try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollowUp = (question: string) => {
    setInput(question);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header - Cursor-style */}
      <div className="border-b bg-background">
        <div className="container mx-auto px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-medium">AI Observability Agent</h1>
                <p className="text-xs text-muted-foreground">Real-time thinking • Tool calling • Cross-platform analysis</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span>Connected</span>
              </div>
              <Badge variant="outline" className="text-xs">
                6 tools available
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          {/* Tab Navigation */}
          <div className="border-b bg-card">
            <div className="container mx-auto px-4">
              <TabsList className="grid w-full max-w-md grid-cols-3">
                <TabsTrigger value="chat" className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Chat
                </TabsTrigger>
                <TabsTrigger value="reasoning" className="flex items-center gap-2">
                  <Brain className="w-4 h-4" />
                  Reasoning
                </TabsTrigger>
                <TabsTrigger value="data" className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Data View
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          {/* Chat Tab */}
          <TabsContent value="chat" className="flex-1 flex flex-col m-0">
            <div className="flex-1 container mx-auto max-w-4xl flex flex-col">
              {/* Messages */}
              <ScrollArea className="flex-1 px-4 py-6">
                <div className="space-y-6">
                  {messages.map((message) => (
                    <div key={message.id} className="w-full space-y-4">
                      {/* User message styling */}
                      {message.type === "user" && (
                        <div className="flex items-start gap-3 p-4 rounded-xl bg-gray-100">
                          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                            <span className="text-white text-sm font-medium">U</span>
                          </div>
                          <div className="flex-1">
                            <div className="whitespace-pre-wrap text-sm leading-relaxed text-gray-900">
                              {message.content}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Agent response - no card, just content */}
                      {message.type === "agent" && message.content && (
                        <div className="text-sm text-gray-700 leading-relaxed">
                          {message.content}
                        </div>
                      )}

                      {/* Show thinking process using ThinkingDisplay */}
                      {message.type === "agent" && message.thinking && message.thinking.length > 0 && (
                        <ThinkingDisplay 
                          thinking={message.thinking}
                          toolCalls={message.toolCalls || []}
                          isActive={false}
                        />
                      )}

                      {/* Tool Calls */}
                      {message.toolCalls && message.toolCalls.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {message.toolCalls.map((toolCall, idx) => (
                            <Badge key={idx} variant="outline" className="flex items-center gap-1">
                              <Zap className="w-3 h-3" />
                              {toolCall.call.toolName} 
                              {toolCall.result.success ? "✅" : "❌"}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* Confidence Score */}
                      {message.confidence && (
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="flex items-center gap-1">
                            <Brain className="w-3 h-3" />
                            {Math.round(message.confidence * 100)}% confidence
                          </Badge>
                        </div>
                      )}

                      {/* Follow-up Questions */}
                      {message.followUps && message.followUps.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-xs text-muted-foreground font-medium">
                            💡 Follow-up questions:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {message.followUps.map((question, idx) => (
                              <Button
                                key={idx}
                                variant="outline"
                                size="sm"
                                className="text-xs h-auto py-1.5 px-3"
                                onClick={() => handleFollowUp(question)}
                              >
                                {question}
                              </Button>
                              ))}
                            </div>
                          </div>
                      )}
                    </div>
                  ))}

                  {/* Streaming message */}
                  {streamingMessage && (
                    <div className="w-full space-y-4">
                      {streamingMessage.content && (
                        <div className="text-sm text-gray-700 leading-relaxed">
                          {streamingMessage.content}
                        </div>
                      )}

                      {/* Real-time thinking display */}
                      {streamingMessage.thinking && streamingMessage.thinking.length > 0 && (
                        <ThinkingDisplay 
                          thinking={streamingMessage.thinking}
                          toolCalls={streamingMessage.toolCalls || []}
                          isActive={true}
                        />
                      )}
                    </div>
                  )}

                  {isLoading && !streamingMessage && (
                    <div className="flex gap-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary shrink-0">
                        <Bot className="w-4 h-4 text-primary-foreground animate-pulse" />
                      </div>
                      <Card className="bg-card flex-1 max-w-[80%]">
                        <CardContent className="p-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full"></div>
                              <span className="animate-pulse">Initializing AI agent...</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
                <div ref={messagesEndRef} />
              </ScrollArea>

              {/* Input Area */}
              <div className="border-t bg-card p-4">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Ask about errors, patterns, or root causes..."
                      className="pr-12"
                      disabled={isLoading}
                    />
                    {input && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                        onClick={() => setInput("")}
                      >
                        ×
                      </Button>
                    )}
                  </div>
                  <Button 
                    onClick={handleSend} 
                    disabled={!input.trim() || isLoading}
                    className="shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Reasoning Tab */}
          <TabsContent value="reasoning" className="flex-1 m-0">
            <div className="h-full container mx-auto max-w-6xl p-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
                {/* Thinking Process */}
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="w-5 h-5" />
                      AI Thinking Process
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-3">
                        {messages
                          .filter(m => m.type === "agent" && m.thinking)
                          .slice(-1)
                          .flatMap(m => m.thinking || [])
                          .map((step, idx) => (
                            <Card key={idx} className={cn(
                              "p-3",
                              step.type === 'action' ? "border-blue-200 bg-blue-50/50" :
                              step.type === 'observation' ? "border-green-200 bg-green-50/50" :
                              step.type === 'reflection' ? "border-purple-200 bg-purple-50/50" :
                              "border-gray-200 bg-gray-50/50"
                            )}>
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  "flex items-center justify-center w-8 h-8 rounded-full text-sm shrink-0",
                                  step.type === 'action' ? "bg-blue-100 text-blue-600" :
                                  step.type === 'observation' ? "bg-green-100 text-green-600" :
                                  step.type === 'reflection' ? "bg-purple-100 text-purple-600" :
                                  "bg-gray-100 text-gray-600"
                                )}>
                                  {step.type === 'action' ? '🔧' :
                                   step.type === 'observation' ? '👁️' :
                                   step.type === 'reflection' ? '🤔' : '💭'}
                                </div>
                                <div className="flex-1 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <div className="font-medium capitalize text-sm">{step.type}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {step.timestamp.toLocaleTimeString()}
                                    </div>
                                  </div>
                                  <div className="text-sm">{step.content}</div>
                                  {step.confidence && (
                                    <Badge variant="secondary" className="text-xs">
                                      {Math.round(step.confidence * 100)}% confidence
                                    </Badge>
                                  )}
                                  {step.metadata && (
                                    <div className="text-xs text-muted-foreground">
                                      {JSON.stringify(step.metadata, null, 2)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Card>
                          ))}
                        {messages.filter(m => m.type === "agent" && m.thinking).length === 0 && (
                          <div className="text-center text-muted-foreground py-8">
                            <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>AI thinking steps will appear here when you ask questions</p>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                {/* Tool Execution */}
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Zap className="w-5 h-5" />
                      Tool Execution
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-3">
                        {messages
                          .filter(m => m.type === "agent" && m.toolCalls)
                          .slice(-1)
                          .flatMap(m => m.toolCalls || [])
                          .map((toolExecution, idx) => (
                            <Card key={idx} className="p-3">
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="flex items-center gap-1">
                                      <Zap className="w-3 h-3" />
                                      {toolExecution.call.toolName}
                                    </Badge>
                                    {toolExecution.result.success ? (
                                      <Badge variant="default" className="bg-green-100 text-green-800 border-green-300">
                                        ✅ Success
                                      </Badge>
                                    ) : (
                                      <Badge variant="destructive">
                                        ❌ Failed
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                
                                <div className="text-sm">
                                  <div className="font-medium mb-1">Reasoning:</div>
                                  <div className="text-muted-foreground">{toolExecution.call.reasoning}</div>
                                </div>

                                <div className="text-sm">
                                  <div className="font-medium mb-1">Parameters:</div>
                                  <div className="bg-muted/50 rounded p-2 font-mono text-xs">
                                    {JSON.stringify(toolExecution.call.parameters, null, 2)}
                                  </div>
                                </div>

                                {toolExecution.result.success && toolExecution.result.data && (
                                  <div className="text-sm">
                                    <div className="font-medium mb-1">Result:</div>
                                    <div className="bg-green-50 border border-green-200 rounded p-2 text-xs">
                                      <pre className="whitespace-pre-wrap">
                                        {typeof toolExecution.result.data === 'string' 
                                          ? toolExecution.result.data 
                                          : JSON.stringify(toolExecution.result.data, null, 2)}
                                      </pre>
                                    </div>
                                  </div>
                                )}

                                {toolExecution.result.metadata && (
                                  <div className="text-xs text-muted-foreground">
                                    Execution time: {toolExecution.result.metadata.executionTime} | 
                                    Source: {toolExecution.result.metadata.source}
                                  </div>
                                )}
                              </div>
                            </Card>
                          ))}
                        {messages.filter(m => m.type === "agent" && m.toolCalls).length === 0 && (
                          <div className="text-center text-muted-foreground py-8">
                            <Zap className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>Tool executions will appear here when the agent uses tools</p>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Data View Tab */}
          <TabsContent value="data" className="flex-1 m-0">
            <div className="h-full container mx-auto max-w-6xl p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <FileText className="w-4 h-4" />
                      Recent Logs
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="space-y-2 text-xs">
                        {Array.from({ length: 20 }, (_, i) => (
                          <div key={i} className="p-2 bg-muted/30 rounded text-xs font-mono">
                            <div className="flex justify-between items-start">
                              <span className={cn(
                                "font-medium",
                                i % 5 === 0 ? "text-red-600" : i % 3 === 0 ? "text-yellow-600" : "text-muted-foreground"
                              )}>
                                {i % 5 === 0 ? "ERROR" : i % 3 === 0 ? "WARN" : "INFO"}
                              </span>
                              <span className="text-muted-foreground">
                                {new Date(Date.now() - i * 60000).toLocaleTimeString()}
                              </span>
                            </div>
                            <div className="mt-1">
                              {i % 5 === 0 ? "Payment API timeout" : 
                               i % 3 === 0 ? "High memory usage" : 
                               "User authentication success"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <MessageSquare className="w-4 h-4" />
                      Slack Activity
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="space-y-3 text-xs">
                        {[
                          { user: "Sarah Chen", message: "Payment gateway is throwing 500s again", channel: "#incidents", time: "2 mins ago" },
                          { user: "Mike Johnson", message: "Users reporting login issues", channel: "#support", time: "5 mins ago" },
                          { user: "Alex Kim", message: "Database connection pool exhausted", channel: "#engineering", time: "12 mins ago" },
                          { user: "Lisa Wang", message: "CDN latency spike detected", channel: "#alerts", time: "18 mins ago" },
                        ].map((msg, i) => (
                          <div key={i} className="p-2 bg-muted/30 rounded">
                            <div className="flex justify-between items-start">
                              <span className="font-medium">{msg.user}</span>
                              <span className="text-muted-foreground">{msg.time}</span>
                            </div>
                            <div className="mt-1">{msg.message}</div>
                            <div className="text-muted-foreground mt-1">{msg.channel}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Ticket className="w-4 h-4" />
                      Linear Issues
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="space-y-3 text-xs">
                        {[
                          { id: "ENG-1234", title: "Payment API intermittent failures", status: "In Progress", priority: "High" },
                          { id: "ENG-1235", title: "Memory leak in user service", status: "To Do", priority: "Medium" },
                          { id: "ENG-1236", title: "Database query optimization", status: "Done", priority: "Low" },
                          { id: "ENG-1237", title: "Error handling improvements", status: "In Review", priority: "Medium" },
                        ].map((issue, i) => (
                          <div key={i} className="p-2 bg-muted/30 rounded">
                            <div className="flex justify-between items-start">
                              <span className="font-medium">{issue.id}</span>
                              <Badge variant={
                                issue.priority === "High" ? "destructive" :
                                issue.priority === "Medium" ? "default" : "secondary"
                              }>
                                {issue.priority}
                              </Badge>
                            </div>
                            <div className="mt-1">{issue.title}</div>
                            <div className="text-muted-foreground mt-1">{issue.status}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
