import { ComponentType } from 'react';

interface EntityMappingsTableProps {
	entityMappings: any[];
	setEntityMappings: (mappings: any[]) => void;
	brokers: any[];
	exchanges: any[];
	servers: any[];
	serverIps: any[];
	dealers: any[];
}

declare const EntityMappingsTable: ComponentType<EntityMappingsTableProps>;
export default EntityMappingsTable;

