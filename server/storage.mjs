export function d1Adapter(client) {
  const result = value => ({results:value.rows.map(row=>Object.fromEntries(Object.entries(row))),meta:{changes:Number(value.rowsAffected)}});
  return {
    async exec(sql){return client.executeMultiple(sql);},
    prepare(sql) {
      let args=[];
      return {
        sql,
        get args(){return args;},
        bind(...values){args=values;return this;},
        async first(){return result(await client.execute({sql,args})).results[0]||null;},
        async all(){return result(await client.execute({sql,args}));},
        async run(){return result(await client.execute({sql,args}));}
      };
    },
    async batch(statements){return (await client.batch(statements.map(s=>({sql:s.sql,args:s.args})), 'write')).map(result);}
  };
}

export function blobAdapter(blob,token) {
  return {
    async get(key){
      try {
        const item=await blob.get('dantzk/'+key,{access:'private',token,useCache:false});
        return item?.statusCode===200?{body:item.stream,httpMetadata:{contentType:item.blob.contentType||'application/octet-stream'}}:null;
      } catch(error){if(error.name==='BlobNotFoundError')return null;throw error;}
    },
    async put(key,bytes,options={}){
      return blob.put('dantzk/'+key,bytes,{access:'private',token,addRandomSuffix:false,allowOverwrite:true,contentType:options.httpMetadata?.contentType||'application/octet-stream'});
    }
  };
}
