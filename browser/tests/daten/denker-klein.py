# Winziges Llama-Modell mit Zufallsgewichten, nur um die Leitung zu pruefen
import numpy as np, gguf
w=gguf.GGUFWriter('klein.gguf','llama'); V=300; E=32; 
w.add_context_length(8192); w.add_embedding_length(E); w.add_block_count(1); w.add_feed_forward_length(64); w.add_head_count(2); w.add_head_count_kv(2); w.add_layer_norm_rms_eps(1e-5); w.add_file_type(0); w.add_vocab_size(V); w.add_rope_dimension_count(16)
toks=[b'<unk>',b'<s>',b'</s>']+[f'<0x{i:02X}>'.encode() for i in range(256)]; toks+=[f'w{i}'.encode() for i in range(V-len(toks))]
ty=[2,3,3]+[6]*256+[1]*(V-259)
w.add_tokenizer_model('llama'); w.add_token_list(toks); w.add_token_scores([0.0]*V); w.add_token_types(ty); w.add_bos_token_id(1); w.add_eos_token_id(2); w.add_unk_token_id(0)
w.add_chat_template("{% for m in messages %}{{ m.role }}: {{ m.content }}\n{% endfor %}")
r=np.random.default_rng(1); f=lambda *s: r.normal(0,.1,s).astype(np.float32)
w.add_tensor('token_embd.weight',f(V,E)); w.add_tensor('output_norm.weight',np.ones(E,np.float32)); w.add_tensor('output.weight',f(V,E))
b='blk.0.'; w.add_tensor(b+'attn_norm.weight',np.ones(E,np.float32)); w.add_tensor(b+'ffn_norm.weight',np.ones(E,np.float32))
for n in ['attn_q','attn_k','attn_v','attn_output']: w.add_tensor(b+n+'.weight',f(E,E))
w.add_tensor(b+'ffn_gate.weight',f(64,E)); w.add_tensor(b+'ffn_up.weight',f(64,E)); w.add_tensor(b+'ffn_down.weight',f(E,64))
w.write_header_to_file(); w.write_kv_data_to_file(); w.write_tensors_to_file(); w.close()
