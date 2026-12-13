var k=new URLSearchParams(location.search).get('code');location.replace('/katalog'+(k?'?code='+encodeURIComponent(k):''));
