declare module 'sql.js' {
  namespace initSqlJs {
    type BindParams = unknown[] | Record<string, unknown>;

    interface Statement {
      bind(values?: BindParams): boolean;
      step(): boolean;
      getAsObject(): Record<string, unknown>;
      free(): boolean;
    }

    interface Database {
      exec(sql: string): unknown[];
      run(sql: string, params?: BindParams): Database;
      prepare(sql: string): Statement;
      close(): void;
    }

    interface SqlJsStatic {
      Database: new (data?: ArrayLike<number> | null) => Database;
    }
  }

  function initSqlJs(config?: Record<string, unknown>): Promise<initSqlJs.SqlJsStatic>;
  export = initSqlJs;
}
