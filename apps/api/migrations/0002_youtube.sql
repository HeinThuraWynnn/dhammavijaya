CREATE TABLE IF NOT EXISTS youtube_sources (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('video','playlist','channel')),
  youtube_id TEXT NOT NULL,
  title TEXT NOT NULL,
  position INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('preview','published','draft')),
  UNIQUE(kind,youtube_id)
);
INSERT OR IGNORE INTO youtube_sources VALUES ('UCcTpTnS55-mViL-3UtKn2qA','channel','UCcTpTnS55-mViL-3UtKn2qA','U Panditabhivamsa Sayadaw',0,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GLPtoKmClPDH_YCwR_H0-a','playlist','PLL6FswdOZg0GLPtoKmClPDH_YCwR_H0-a','English Dhamma Talks',10,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0Eth5TvsybQMqaCC3Oc9l5b','playlist','PLL6FswdOZg0Eth5TvsybQMqaCC3Oc9l5b','ဒါန - သီလအကြောင်း သိကောင်းစရာတရားတော်',20,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GQb-8UqTjWa7DRJaDHm6cc','playlist','PLL6FswdOZg0GQb-8UqTjWa7DRJaDHm6cc','ကံ',30,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0FJE03Xo-_FR2yN4fD8NdXj','playlist','PLL6FswdOZg0FJE03Xo-_FR2yN4fD8NdXj','ဒုက္ခသစ္စာ တရားတော်',40,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GC-mHL8ixw8LO6n6iJQ3Rs','playlist','PLL6FswdOZg0GC-mHL8ixw8LO6n6iJQ3Rs','တရားရစေရန် အချက် ၅ချက် တရားတော်',50,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GX5qxS1bagx3e1zgrefI9S','playlist','PLL6FswdOZg0GX5qxS1bagx3e1zgrefI9S','နိဗာန်',60,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0FoH79W4gypIHv0oosK3xeR','playlist','PLL6FswdOZg0FoH79W4gypIHv0oosK3xeR','အဓိပ္ပါယ်',70,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0HQx8dM801JiThDsnM83sgq','playlist','PLL6FswdOZg0HQx8dM801JiThDsnM83sgq','လမ်း',80,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0EkwaH0EdEIP-aGxGjn6sXY','playlist','PLL6FswdOZg0EkwaH0EdEIP-aGxGjn6sXY','ပုထုဇဉ်',90,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0FyWb1B4D2kLKMsDC6kHl_n','playlist','PLL6FswdOZg0FyWb1B4D2kLKMsDC6kHl_n','စိတ်အကြောင်း',100,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0EHX1zilBcSnHV1TVOW4x3u','playlist','PLL6FswdOZg0EHX1zilBcSnHV1TVOW4x3u','ဝေဒနာနုပဿနာ',110,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0EjiKhSKIArsMxYkVU22f08','playlist','PLL6FswdOZg0EjiKhSKIArsMxYkVU22f08','ကိလေသာ',120,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GfnDMU0P1sezH4j2G_OB_V','playlist','PLL6FswdOZg0GfnDMU0P1sezH4j2G_OB_V','အမေးအဖြေ',130,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0HKzFGhPSpI2PmDOU1Ms97y','playlist','PLL6FswdOZg0HKzFGhPSpI2PmDOU1Ms97y','စိတ္တနုပဿနာ',140,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GjQT7ECPJa3YkgQ50EU4nZ','playlist','PLL6FswdOZg0GjQT7ECPJa3YkgQ50EU4nZ','သီလ၊ သမာဓိ၊ ပညာသိက္ခ',150,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0Ey1UZlXCTmQqhBwpJsEUCf','playlist','PLL6FswdOZg0Ey1UZlXCTmQqhBwpJsEUCf','ဝိပဿနာ',160,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0ElIpzbQu48ISs4G358QJwr','playlist','PLL6FswdOZg0ElIpzbQu48ISs4G358QJwr','သတိပဌာန်',170,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GlCIDiqHdIR8AercQo5ppw','playlist','PLL6FswdOZg0GlCIDiqHdIR8AercQo5ppw','သတိ၏အရေးကြီးပုံ',180,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0HLNZ-CqV6wnkKeCsDCy-Vp','playlist','PLL6FswdOZg0HLNZ-CqV6wnkKeCsDCy-Vp','သတိ၏ အရည်အချင်း၊ အာတာပီလုံ့လဝိရိယ',190,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GfMCMlUYMQXo_9jYmYv6Hy','playlist','PLL6FswdOZg0GfMCMlUYMQXo_9jYmYv6Hy','ကထိန်',200,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0FYnDnjwi3N7Cq4Ohhpqh6c','playlist','PLL6FswdOZg0FYnDnjwi3N7Cq4Ohhpqh6c','ဥဒ္ဒေသ ဝိဘင်္ဂသုတ်',210,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GNL4MDmn8-GccMcvhB2SvG','playlist','PLL6FswdOZg0GNL4MDmn8-GccMcvhB2SvG','ကောင်းခြင်းလေးဖြာ မင်္ဂလာ တရားတော်',220,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0EVYljr_tBBW0zvX65qePPn','playlist','PLL6FswdOZg0EVYljr_tBBW0zvX65qePPn','ပမာဒ အပ္ပမာဒ တရားတော်',230,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0EDzxQCi1uNHBmik1bSLAyV','playlist','PLL6FswdOZg0EDzxQCi1uNHBmik1bSLAyV','အနေကျန အသေလှ တရားတော်',240,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0Gh8JuwEuaZ4DaOvTuQOaOM','playlist','PLL6FswdOZg0Gh8JuwEuaZ4DaOvTuQOaOM','တိုးတက်နေမှ မြတ်ဗုဒ္ဓနှစ်ခြိုက်သည်',250,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0Eb-yZ5LkF10zTBsgAMwUC8','playlist','PLL6FswdOZg0Eb-yZ5LkF10zTBsgAMwUC8','စစ်ကိုင်း ကျစွာချောင် ပဌမအကြိမ် တရားစခန်းပွဲ',260,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0GGYijwsV0cDm5a5_b-wZYw','playlist','PLL6FswdOZg0GGYijwsV0cDm5a5_b-wZYw','ချမ်းသာလေးပါး မြတ်တရား',270,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0F430pefEFASBsXQyTIQdY0','playlist','PLL6FswdOZg0F430pefEFASBsXQyTIQdY0','အရဏဝိဘင်္ဂသုတ်',280,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0G3s0X86ReU_ZaVJByADzrz','playlist','PLL6FswdOZg0G3s0X86ReU_ZaVJByADzrz','One Day at Panditarama',290,'published');
INSERT OR IGNORE INTO youtube_sources VALUES ('PLL6FswdOZg0FdxQCcZ4PMVM1xkXko9FJb','playlist','PLL6FswdOZg0FdxQCcZ4PMVM1xkXko9FJb','𝗣𝗮𝗻𝗱𝗶𝘁𝗮𝗿𝗮𝗺𝗮 𝗙𝗼𝗿𝗲𝘀𝘁 𝗠𝗲𝗱𝗶𝘁𝗮𝘁𝗶𝗼𝗻 𝗖𝗲𝗻𝘁𝗲𝗿',300,'published');
