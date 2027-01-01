import videosData from '../data/videos.json'
import type { VideoItem } from '../types'
import { trad } from '../utils/trad'

const videos = videosData as VideoItem[]

export default function VideoFeature() {
  if (videos.length === 0) return null

  return (
    <div className="video-feature-list">
      {videos.map((v) => {
        const live = !!v.src
        return (
          <article key={v.id} className={`video-feature${live ? '' : ' pending'}`}>
            <div
              className={`video-cover${v.poster ? ' has-poster' : ' is-placeholder'}`}
              data-mark="訪"
            >
              {v.poster && <img src={v.poster} alt={trad(v.title)} loading="lazy" />}
              {!v.poster && <span className="video-badge">{trad(v.meta)}</span>}
              {!v.poster && (
                <>
                  <span className="video-cover-frame" aria-hidden="true" />
                  <span className="video-vert">{trad(v.title)}</span>
                  <span className="video-seal" aria-hidden="true">
                    集
                  </span>
                  <span className="video-cover-line" aria-hidden="true" />
                  <span className="video-cover-sub">沈紹文 · 集句詩集</span>
                </>
              )}
              <span className="video-play" aria-hidden="true" />
            </div>

            <div className="video-body">
              <span className="video-kicker">
                作者影像 · {trad(v.meta)}
              </span>
              <h3 className="video-title">{trad(v.title)}</h3>
              <p className="video-desc">{v.desc}</p>
              {!!v.points?.length && (
                <ul className="video-points">
                  {v.points.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              )}
              <div className="video-foot">
                {live ? (
                  <>
                    <a
                      className="btn primary video-btn"
                      href={v.src}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ▶ {trad('去视频号观看')}
                    </a>
                    <span className="video-note">在微信裡打開可直接跳轉視頻號</span>
                  </>
                ) : (
                  <span className="video-soon">{trad('即将上线 · 敬请期待')}</span>
                )}
              </div>
              {v.qr && (
                <div className="video-qr">
                  <img src={v.qr} alt={trad('微信扫码观看')} loading="lazy" />
                  <span>{trad('微信扫码观看')}</span>
                </div>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}
