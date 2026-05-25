export interface BrokerSettings {
	timezone?: string;
	currency?: string;
	[key: string]: string | undefined;
}

export interface Broker {
	broker_id: number;
	name: string;
	margin_rate?: number | string;
	interest_rate?: number | string;
	line_charge?: number | string;
	card_cost?: number | string;
	server_cost_default?: number | string;
	settings?: BrokerSettings;
}

export interface ServerEntry {
	server_id: number;
	exchange_id: number;
	server_name: string;
	server_cost?: number | string;
	capacity?: number | string;
}

export interface Code {
	id: string;
	code: string;
	server?: string;
}

export interface Exchange {
	id: string;
	name: string;
}

export interface UserEntry {
	id: string;
	name: string;
	userId: string;
	employeeName: string;
	clientCode?: string;
}

export interface Strategy {
	id: string;
	name: string;
}

export interface StrategyType {
	id: string;
	name: string;
}

export interface TagEntry {
	id: string;
	value: string;
	color: string;
}
