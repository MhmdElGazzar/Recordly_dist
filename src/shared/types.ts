export interface NetworkRequest {
  id: string;
  url: string;
  method: string;
  requestHeaders?: Record<string, string>;
  requestBody?: string;
  responseStatus?: number;
  responseHeaders?: Record<string, string>;
  responseBody?: string;
  timestamp: number;
  duration?: number;
}

export interface Step {
  id: string;
  type: 'click' | 'input' | 'change' | 'assertion';
  target: string;
  selector: string;
  value?: string;
  timestamp: number;
  index: number;
  innerHTML?: string;
  attributes?: Record<string, string>;
  confidence?: number;
  relatedNetworkRequests?: NetworkRequest[];
}

export interface AssertionStep extends Step {
  type: 'assertion';
  assertionType: 'visible' | 'text' | 'attribute' | 'value' | 'enabled';
  expectedValue: string;
}

export type MessageType = 
  | 'RECORDING_STATUS_UPDATE'
  | 'NEW_STEP_RECORDED'
  | 'VALIDATE_SELECTOR'
  | 'NETWORK_REQUEST_CAPTURED'
  | 'ASSERTION_MODE_UPDATE'
  | 'ADD_ASSERTION';

export interface RecordingStatusMessage {
  type: 'RECORDING_STATUS_UPDATE';
  isRecording: boolean;
}

export interface NewStepMessage {
  type: 'NEW_STEP_RECORDED';
  step: Step;
}

export interface ValidateSelectorMessage {
  type: 'VALIDATE_SELECTOR';
  selector: string;
}

export interface NetworkRequestMessage {
  type: 'NETWORK_REQUEST_CAPTURED';
  request: NetworkRequest;
}

export interface AssertionModeMessage {
  type: 'ASSERTION_MODE_UPDATE';
  isAssertionMode: boolean;
}

export interface AddAssertionMessage {
  type: 'ADD_ASSERTION';
  assertion: AssertionStep;
}

export type ChromeMessage = 
  | RecordingStatusMessage 
  | NewStepMessage 
  | ValidateSelectorMessage
  | NetworkRequestMessage
  | AssertionModeMessage
  | AddAssertionMessage;
