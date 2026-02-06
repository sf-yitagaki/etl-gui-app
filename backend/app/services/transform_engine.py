"""SQL generation engine for workflow transformations."""
from typing import Any, Optional
from app.models.schemas import WorkflowNode, WorkflowEdge


class SQLGenerator:
    """Generates SQL from workflow nodes."""
    
    def __init__(self, nodes: list[WorkflowNode], edges: list[WorkflowEdge]):
        self.nodes = {node.id: node for node in nodes}
        self.edges = edges
        self.node_sql_cache: dict[str, str] = {}
        
    def get_upstream_nodes(self, node_id: str) -> list[str]:
        """Get all upstream node IDs for a given node."""
        return [edge.source for edge in self.edges if edge.target == node_id]
    
    def get_downstream_nodes(self, node_id: str) -> list[str]:
        """Get all downstream node IDs for a given node."""
        return [edge.target for edge in self.edges if edge.source == node_id]
    
    def generate_sql(self, node_id: str) -> str:
        """Generate SQL for a node and all its upstream dependencies."""
        if node_id in self.node_sql_cache:
            return self.node_sql_cache[node_id]
        
        node = self.nodes.get(node_id)
        if not node:
            raise ValueError(f"Node {node_id} not found")
        
        sql = self._generate_node_sql(node)
        self.node_sql_cache[node_id] = sql
        return sql
    
    def _generate_node_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for a specific node type."""
        node_type = node.type
        config = node.data.config
        
        if node_type == "input":
            return self._generate_input_sql(node)
        elif node_type == "filter":
            return self._generate_filter_sql(node)
        elif node_type == "select":
            return self._generate_select_sql(node)
        elif node_type == "sort":
            return self._generate_sort_sql(node)
        elif node_type == "join":
            return self._generate_join_sql(node)
        elif node_type == "aggregate":
            return self._generate_aggregate_sql(node)
        elif node_type == "calculated":
            return self._generate_calculated_sql(node)
        elif node_type == "distinct":
            return self._generate_distinct_sql(node)
        elif node_type == "limit":
            return self._generate_limit_sql(node)
        elif node_type == "union":
            return self._generate_union_sql(node)
        elif node_type == "output":
            return self._generate_output_sql(node)
        else:
            raise ValueError(f"Unknown node type: {node_type}")
    
    def _get_upstream_sql(self, node: WorkflowNode) -> str:
        """Get the SQL from upstream node as a CTE source."""
        upstream_ids = self.get_upstream_nodes(node.id)
        if not upstream_ids:
            raise ValueError(f"Node {node.id} has no upstream source")
        
        # For most nodes, there's only one upstream
        upstream_id = upstream_ids[0]
        return self.generate_sql(upstream_id)
    
    def _generate_input_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for input (source table) node."""
        config = node.data.config
        database = config.get("database", "")
        schema = config.get("schema", "")
        table = config.get("table", "")
        
        if not all([database, schema, table]):
            raise ValueError("Input node requires database, schema, and table")
        
        return f'SELECT * FROM "{database}"."{schema}"."{table}"'
    
    def _generate_filter_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for filter node."""
        upstream_sql = self._get_upstream_sql(node)
        config = node.data.config
        conditions = config.get("conditions", [])
        logic = config.get("logic", "AND")  # AND or OR
        
        if not conditions:
            return upstream_sql
        
        where_clauses = []
        for cond in conditions:
            column = cond.get("column", "")
            operator = cond.get("operator", "=")
            value = cond.get("value")
            
            if operator in ("IS NULL", "IS NOT NULL"):
                where_clauses.append(f'"{column}" {operator}')
            elif operator == "IN":
                if isinstance(value, list):
                    values_str = ", ".join(f"'{v}'" if isinstance(v, str) else str(v) for v in value)
                    where_clauses.append(f'"{column}" IN ({values_str})')
            elif operator == "LIKE":
                where_clauses.append(f'"{column}" LIKE \'{value}\'')
            elif operator == "BETWEEN":
                if isinstance(value, list) and len(value) == 2:
                    where_clauses.append(f'"{column}" BETWEEN {value[0]} AND {value[1]}')
            else:
                if isinstance(value, str):
                    where_clauses.append(f'"{column}" {operator} \'{value}\'')
                else:
                    where_clauses.append(f'"{column}" {operator} {value}')
        
        where_clause = f" {logic} ".join(where_clauses)
        return f"SELECT * FROM ({upstream_sql}) AS src WHERE {where_clause}"
    
    def _generate_select_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for select (column selection) node."""
        upstream_sql = self._get_upstream_sql(node)
        config = node.data.config
        columns = config.get("columns", [])
        
        if not columns:
            return upstream_sql
        
        # Handle column aliases
        select_parts = []
        for col in columns:
            if isinstance(col, dict):
                name = col.get("name", "")
                alias = col.get("alias", "")
                if alias and alias != name:
                    select_parts.append(f'"{name}" AS "{alias}"')
                else:
                    select_parts.append(f'"{name}"')
            else:
                select_parts.append(f'"{col}"')
        
        columns_str = ", ".join(select_parts)
        return f"SELECT {columns_str} FROM ({upstream_sql}) AS src"
    
    def _generate_sort_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for sort node."""
        upstream_sql = self._get_upstream_sql(node)
        config = node.data.config
        sort_columns = config.get("columns", [])
        
        if not sort_columns:
            return upstream_sql
        
        order_parts = []
        for sort in sort_columns:
            column = sort.get("column", "")
            direction = sort.get("direction", "ASC").upper()
            nulls = sort.get("nulls", "")  # FIRST or LAST
            
            part = f'"{column}" {direction}'
            if nulls:
                part += f" NULLS {nulls}"
            order_parts.append(part)
        
        order_clause = ", ".join(order_parts)
        return f"SELECT * FROM ({upstream_sql}) AS src ORDER BY {order_clause}"
    
    def _generate_join_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for join node."""
        upstream_ids = self.get_upstream_nodes(node.id)
        if len(upstream_ids) < 2:
            raise ValueError("Join node requires at least 2 upstream sources")
        
        config = node.data.config
        join_type = config.get("join_type", "INNER").upper()
        join_conditions = config.get("conditions", [])
        
        # Determine which edge is left and which is right
        left_id = None
        right_id = None
        for edge in self.edges:
            if edge.target == node.id:
                if edge.targetHandle == "right":
                    right_id = edge.source
                else:
                    left_id = edge.source
        
        # Fallback if handles not properly set
        if not left_id:
            left_id = upstream_ids[0]
        if not right_id:
            right_id = upstream_ids[1] if len(upstream_ids) > 1 else upstream_ids[0]
        
        left_sql = self.generate_sql(left_id)
        right_sql = self.generate_sql(right_id)
        
        # Get join key columns (these will only come from left table)
        join_left_cols = set()
        join_right_cols = set()
        for cond in join_conditions:
            left_col = cond.get("left_column", "")
            right_col = cond.get("right_column", "")
            if left_col:
                join_left_cols.add(left_col)
            if right_col:
                join_right_cols.add(right_col)
        
        # Get column info from node data if available
        node_data = node.data
        left_columns = []
        right_columns = []
        
        if hasattr(node_data, 'leftInputColumns') and node_data.leftInputColumns:
            left_columns = [c.get('name') if isinstance(c, dict) else c for c in node_data.leftInputColumns]
        if hasattr(node_data, 'rightInputColumns') and node_data.rightInputColumns:
            right_columns = [c.get('name') if isinstance(c, dict) else c for c in node_data.rightInputColumns]
        
        # Build SELECT clause to avoid duplicate column names
        select_parts = []
        
        if left_columns and right_columns:
            # We have column info - be explicit about which columns to include
            
            # Include all columns from left table
            for col in left_columns:
                select_parts.append(f'left_tbl."{col}"')
            
            # Include columns from right table, excluding join keys (which are duplicates)
            for col in right_columns:
                if col in join_right_cols:
                    # Skip join key columns from right table (already included from left)
                    continue
                # Check if this column name also exists in left table
                if col in left_columns:
                    # Rename to avoid conflict
                    select_parts.append(f'right_tbl."{col}" AS "right_{col}"')
                else:
                    select_parts.append(f'right_tbl."{col}"')
        else:
            # Fallback: Use SELECT * but note this may cause errors with duplicate columns
            # This is a last resort when column info is not available
            select_parts = ["left_tbl.*"]
            # For right table, we can't know the columns, so we have to use *
            # This will fail if there are duplicate column names
            select_parts.append("right_tbl.*")
        
        select_clause = ", ".join(select_parts)
        
        # Build join condition
        on_clauses = []
        for cond in join_conditions:
            left_col = cond.get("left_column", "")
            right_col = cond.get("right_column", "")
            on_clauses.append(f'left_tbl."{left_col}" = right_tbl."{right_col}"')
        
        on_clause = " AND ".join(on_clauses) if on_clauses else "1=1"
        
        return f"""
            SELECT {select_clause} FROM ({left_sql}) AS left_tbl
            {join_type} JOIN ({right_sql}) AS right_tbl
            ON {on_clause}
        """
    
    def _generate_aggregate_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for aggregate node."""
        upstream_sql = self._get_upstream_sql(node)
        config = node.data.config
        group_by = config.get("group_by", [])
        aggregations = config.get("aggregations", [])
        
        if not aggregations:
            return upstream_sql
        
        # Build SELECT parts
        select_parts = [f'"{col}"' for col in group_by]
        
        for agg in aggregations:
            column = agg.get("column", "*")
            func = agg.get("function", "COUNT").upper()
            alias = agg.get("alias", f"{func}_{column}")
            
            if column == "*":
                select_parts.append(f'{func}(*) AS "{alias}"')
            else:
                select_parts.append(f'{func}("{column}") AS "{alias}"')
        
        select_clause = ", ".join(select_parts)
        
        sql = f"SELECT {select_clause} FROM ({upstream_sql}) AS src"
        
        if group_by:
            group_clause = ", ".join(f'"{col}"' for col in group_by)
            sql += f" GROUP BY {group_clause}"
        
        return sql
    
    def _generate_calculated_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for calculated column node."""
        upstream_sql = self._get_upstream_sql(node)
        config = node.data.config
        calculations = config.get("calculations", [])
        
        if not calculations:
            return upstream_sql
        
        # Add calculated columns
        calc_parts = []
        for calc in calculations:
            name = calc.get("name", "")
            expression = calc.get("expression", "")
            calc_parts.append(f'{expression} AS "{name}"')
        
        calc_clause = ", ".join(calc_parts)
        return f"SELECT *, {calc_clause} FROM ({upstream_sql}) AS src"
    
    def _generate_distinct_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for distinct (deduplicate) node."""
        upstream_sql = self._get_upstream_sql(node)
        config = node.data.config
        columns = config.get("columns", [])
        
        if columns:
            # Deduplicate based on specific columns
            cols_str = ", ".join(f'"{col}"' for col in columns)
            return f"""
                SELECT * FROM ({upstream_sql}) AS src
                QUALIFY ROW_NUMBER() OVER (PARTITION BY {cols_str} ORDER BY 1) = 1
            """
        else:
            return f"SELECT DISTINCT * FROM ({upstream_sql}) AS src"
    
    def _generate_limit_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for limit node."""
        upstream_sql = self._get_upstream_sql(node)
        config = node.data.config
        limit = config.get("limit", 100)
        offset = config.get("offset", 0)
        
        sql = f"SELECT * FROM ({upstream_sql}) AS src LIMIT {limit}"
        if offset > 0:
            sql += f" OFFSET {offset}"
        return sql
    
    def _generate_union_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for union node."""
        upstream_ids = self.get_upstream_nodes(node.id)
        if len(upstream_ids) < 2:
            raise ValueError("Union node requires at least 2 upstream sources")
        
        config = node.data.config
        union_type = "UNION ALL" if config.get("all", True) else "UNION"
        
        sql_parts = [f"({self.generate_sql(uid)})" for uid in upstream_ids]
        return f" {union_type} ".join(sql_parts)
    
    def _generate_output_sql(self, node: WorkflowNode) -> str:
        """Generate SQL for output node (returns upstream SQL)."""
        return self._get_upstream_sql(node)
    
    def generate_full_sql(self, target_node_id: str) -> str:
        """Generate complete SQL with CTEs for a target node."""
        # Simple version: just generate nested SQL
        return self.generate_sql(target_node_id)
    
    def generate_create_table_sql(
        self, 
        target_node_id: str,
        database: str,
        schema: str,
        table: str,
        mode: str = "CREATE"
    ) -> str:
        """Generate SQL to write results to a table."""
        source_sql = self.generate_sql(target_node_id)
        full_table_name = f'"{database}"."{schema}"."{table}"'
        
        if mode == "CREATE":
            return f"CREATE OR REPLACE TABLE {full_table_name} AS {source_sql}"
        elif mode == "APPEND":
            return f"INSERT INTO {full_table_name} {source_sql}"
        elif mode == "REPLACE":
            return f"""
                TRUNCATE TABLE {full_table_name};
                INSERT INTO {full_table_name} {source_sql}
            """
        else:
            raise ValueError(f"Unknown write mode: {mode}")
