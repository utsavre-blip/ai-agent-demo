import { tools, getToolByName, ToolResult } from './agent-tools';

// Streaming AI Agent that emits thinking steps in real-time
export interface ThinkingStep {
  type: 'thought' | 'action' | 'observation' | 'reflection';
  content: string;
  timestamp: Date;
  confidence?: number;
  metadata?: Record<string, any>;
}

export interface ToolCall {
  toolName: string;
  parameters: Record<string, any>;
  reasoning: string;
}

export interface StreamingUpdate {
  type: 'thinking' | 'tool_call' | 'result' | 'complete';
  data: any;
}

export class StreamingAgent {
  private onUpdate: (update: StreamingUpdate) => void;
  private thinking: ThinkingStep[] = [];
  private toolResults: Array<{ call: ToolCall; result: ToolResult }> = [];
  private context: Record<string, any> = {};

  constructor(onUpdate: (update: StreamingUpdate) => void) {
    this.onUpdate = onUpdate;
  }

  async processQuery(query: string): Promise<{
    response: string;
    thinking: ThinkingStep[];
    toolCalls: Array<{ call: ToolCall; result: ToolResult }>;
    confidence: number;
  }> {
    this.thinking = [];
    this.toolResults = [];
    this.context = {};

    // Phase 1: Analysis
    await this.emitThinking('thought', 'To identify root causes of recurring critical errors, I need to think systematically about the observability signals and correlation patterns');
    
    const goalAnalysis = this.analyzeQuery(query);
    await this.emitThinking('thought', `I'll focus on: ${goalAnalysis.areas.join(', ')}`);

    // Phase 2: Tool Planning and Execution
    const toolSequence = this.planToolSequence(query);
    
    for (let i = 0; i < toolSequence.length; i++) {
      const toolPlan = toolSequence[i];
      
      // Show planning/thinking before action
      if (i > 0) {
        await this.emitThinking('thought', 'Based on the previous results, I need to gather more information to complete the analysis...');
      }
      
      // Execute the action
      await this.emitThinking('action', toolPlan.description);
      await this.executeToolWithStreaming(toolPlan.toolCall);
      
      // Brief reflection between actions (except for last one)
      if (i < toolSequence.length - 1) {
        await this.emitThinking('reflection', 'Processing results and determining next steps...');
      }
    }

    // Phase 3: Synthesis
    await this.emitThinking('reflection', 'Synthesizing all findings into comprehensive insights...');
    const conclusion = await this.synthesizeFindings();

    this.onUpdate({
      type: 'complete',
      data: {
        response: conclusion,
        thinking: this.thinking,
        toolCalls: this.toolResults,
        confidence: this.calculateConfidence()
      }
    });

    return {
      response: conclusion,
      thinking: this.thinking,
      toolCalls: this.toolResults,
      confidence: this.calculateConfidence()
    };
  }

  private async emitThinking(type: ThinkingStep['type'], content: string, confidence?: number, metadata?: Record<string, any>) {
    const step: ThinkingStep = {
      type,
      content,
      timestamp: new Date(),
      confidence,
      metadata
    };
    
    this.thinking.push(step);
    this.onUpdate({
      type: 'thinking',
      data: step
    });

    // Simulate realistic thinking time - faster for demo
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 800));
  }

  private analyzeQuery(query: string): { goal: string; areas: string[]; priority: string } {
    const lowercaseQuery = query.toLowerCase();
    
    if (lowercaseQuery.includes('error') || lowercaseQuery.includes('critical')) {
      return {
        goal: 'Identify and analyze critical errors in the system',
        areas: ['error logs', 'service metrics', 'incident reports'],
        priority: 'high'
      };
    }
    
    return {
      goal: 'Analyze system observability data',
      areas: ['logs', 'metrics', 'team communications'],
      priority: 'medium'
    };
  }

  private planToolSequence(query: string): Array<{ description: string; toolCall: ToolCall }> {
    const sequence = [];
    
    // Match the exact sequence from the screenshot
    sequence.push({
      description: 'Reading about errors or exceptions',
      toolCall: {
        toolName: 'query_logs',
        parameters: {
          query: 'error',
          level: 'ERROR',
          timeRange: '24h'
        },
        reasoning: 'Starting with error logs to identify critical issues and patterns'
      }
    });

    sequence.push({
      description: 'Searching errors or exceptions in project Sazabi',
      toolCall: {
        toolName: 'search_slack',
        parameters: {
          query: 'error',
          channel: '#incidents',
          timeRange: '24h'
        },
        reasoning: 'Checking team communications for incident context and user reports'
      }
    });

    sequence.push({
      description: 'Reading messages in #incidents',
      toolCall: {
        toolName: 'get_service_metrics',
        parameters: {
          timeRange: '24h'
        },
        reasoning: 'Gathering service health metrics to assess system status'
      }
    });

    // Add a duplicate step to match the screenshot pattern
    sequence.push({
      description: 'Reading messages in #incidents',
      toolCall: {
        toolName: 'search_slack',
        parameters: {
          query: 'incidents',
          channel: '#incidents',
          timeRange: '24h'
        },
        reasoning: 'Double-checking incident channel for additional context'
      }
    });

    return sequence;
  }

  private async executeToolWithStreaming(toolCall: ToolCall): Promise<void> {
    this.onUpdate({
      type: 'tool_call',
      data: toolCall
    });

    const tool = getToolByName(toolCall.toolName);
    if (!tool) {
      await this.emitThinking('observation', `Error: Tool ${toolCall.toolName} not found`, 0.1);
      return;
    }

    try {
      const startTime = Date.now();
      const result = await tool.execute(toolCall.parameters);
      const executionTime = Date.now() - startTime;

      this.toolResults.push({ call: toolCall, result });

      this.onUpdate({
        type: 'result',
        data: { call: toolCall, result }
      });

      // Emit observation about the results
      if (result.success) {
        const summary = this.extractDataSummary(result);
        await this.emitThinking(
          'action', 
          `${this.getToolDescription(toolCall.toolName)}`, 
          0.8,
          { 
            tool: toolCall.toolName,
            success: true,
            executionTime: `${executionTime}ms`
          }
        );
        this.updateContext(toolCall.toolName, result.data);
      } else {
        await this.emitThinking('observation', `Tool execution failed: ${result.error}`, 0.2);
      }

    } catch (error) {
      await this.emitThinking('observation', `Unexpected error: ${error}`, 0.1);
    }
  }

  private extractDataSummary(result: ToolResult): string {
    if (!result.success || !result.data) return "No data returned";

    const data = result.data;
    
    if (data.results) {
      return `${data.results.length} log entries with ${data.totalCount || 0} total occurrences`;
    }
    
    if (data.issues) {
      return `${data.issues.length} Linear issues found`;
    }
    
    if (data.messages) {
      return `${data.messages.length} Slack messages from ${data.channel}`;
    }
    
    if (data.allServices) {
      return `${Object.keys(data.allServices).length} services monitored, ${data.activeAlerts?.length || 0} alerts`;
    }
    
    return "Data retrieved successfully";
  }

  private updateContext(toolName: string, data: any): void {
    switch (toolName) {
      case 'query_logs':
        if (data.results) {
          this.context.errors = data.results;
          this.context.topError = data.results[0];
          this.context.affectedServices = [...new Set(data.results.map((r: any) => r.service))];
        }
        break;
        
      case 'search_slack':
        this.context.slackActivity = data;
        this.context.activeIncidents = data.messages?.length > 0;
        break;
        
      case 'get_service_metrics':
        this.context.serviceHealth = data.allServices || { [data.service]: data.metrics };
        this.context.alerts = data.alerts || [];
        break;
    }
  }

  private async synthesizeFindings(): Promise<string> {
    const context = this.context;
    let response = `## 🔍 Root Cause Analysis Results\n\n`;

    // Critical Findings
    if (context.errors && context.errors.length > 0) {
      response += `**Critical Findings:**\n`;
      response += `- ${context.errors.length} error types identified\n`;
      if (context.affectedServices) {
        response += `- ${context.affectedServices.length} services affected: ${context.affectedServices.join(', ')}\n`;
      }
      response += `\n`;
    }

    // Primary Issue
    if (context.topError) {
      response += `**Primary Issue:**\n`;
      response += `- **Error**: ${context.topError.message}\n`;
      response += `- **Frequency**: ${context.topError.count} occurrences\n`;
      response += `- **Service**: ${context.topError.service}\n\n`;
    }

    // Cross-Platform Evidence
    response += `**Cross-Platform Evidence:**\n`;
    response += `- **Logs**: Error patterns detected in application logs\n`;
    if (context.slackActivity) {
      response += `- **Team Communications**: Active discussions in incident channels\n`;
    }
    if (context.serviceHealth) {
      const serviceCount = Object.keys(context.serviceHealth).length;
      response += `- **Service Metrics**: ${serviceCount} services monitored\n`;
    }
    response += `\n`;

    // Service Health
    if (context.serviceHealth) {
      response += `**Service Health Status:**\n`;
      Object.entries(context.serviceHealth).forEach(([service, health]: [string, any]) => {
        const status = health.errorRate > 0.02 ? "🔴 Critical" : health.errorRate > 0.01 ? "🟡 Warning" : "🟢 Healthy";
        response += `- **${service}**: ${status} (${(health.uptime * 100).toFixed(1)}% uptime, ${(health.errorRate * 100).toFixed(2)}% error rate)\n`;
      });
      response += `\n`;
    }

    // Recommendations
    response += `**Root Cause Assessment:**\n`;
    response += `1. **Primary Cause**: ${context.topError?.message || 'System overload'} in ${context.topError?.service || 'multiple services'}\n`;
    response += `2. **Contributing Factors**: High error rate and service degradation\n`;
    response += `3. **Impact**: ${context.affectedServices?.length || 'Multiple'} services affected\n`;
    response += `4. **Urgency**: Immediate attention required\n\n`;

    response += `**Immediate Actions:**\n`;
    response += `1. **Investigate** the primary error pattern\n`;
    response += `2. **Scale** affected services if resource-related\n`;
    response += `3. **Monitor** error rate trends\n`;
    response += `4. **Coordinate** with team via Slack channels`;

    return response;
  }

  private calculateConfidence(): number {
    let confidence = 0.5;
    
    confidence += this.toolResults.length * 0.15;
    if (this.context.errors) confidence += 0.2;
    if (this.context.serviceHealth) confidence += 0.1;
    if (this.context.slackActivity) confidence += 0.05;
    
    return Math.min(confidence, 0.95);
  }

  private getToolDescription(toolName: string): string {
    switch (toolName) {
      case 'query_logs':
        return 'Reading about errors or exceptions';
      case 'search_slack':
        return 'Searching errors or exceptions in project Sazabi';
      case 'get_service_metrics':
        return 'Reading messages in #incidents';
      default:
        return `Using ${toolName}`;
    }
  }
}
