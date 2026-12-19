import DemoWeddingGift from "../../../shared/v10/DemoWeddingGift";

export default function Gift({ lang = "km", copy }) {
  return (
    <section id="lv-gift" className="lv-section">
      <div className="lv-block">
        <h2 className="lv-section-title">{copy("អំណោយ", "Gifts")}</h2>
        <p className="lv-section-sub">{copy("វត្តមានរបស់អ្នកគឺជាអំណោយដ៏មានតម្លៃបំផុត។", "Sharing this evening with you is the greatest gift.")}</p>
        <DemoWeddingGift
          variant="royal-garden"
          english={lang === "en"}
          heading={false}
          isWeddingDemo={false}
        />
      </div>
    </section>
  );
}
