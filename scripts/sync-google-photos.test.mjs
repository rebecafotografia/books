import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAlbum} from './sync-google-photos.mjs';
test('reads only album entries and reports continuation',()=>{
 const payload=[null,[['photo1',['https://lh3.googleusercontent.com/pw/abc_123',4000,3000]],['invalid',['https://example.com/a',100,100]]],'next'];
 const html="<script>AF_initDataCallback({key: 'ds:1', data:"+JSON.stringify(payload)+", sideChannel: {}});</script>";
 assert.deepEqual(parseAlbum(html),{photos:[{uid:'photo1',url:'https://lh3.googleusercontent.com/pw/abc_123',width:4000,height:3000}],partial:true});
});
test('rejects unexpected pages',()=>assert.throws(()=>parseAlbum('<html>login</html>')));