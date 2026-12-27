import { stories } from "../data/stories";
import { familyPath, productPath } from "./urls";
import { imageDescription } from "./images";

export default function Story({ story }: { story: (typeof stories)[number] }) {
  return (
    <article className="story">
      <h1>{story.title}</h1>
      <p className="static-intro">{story.intro}</p>
      {story.chapters.map(({ product, title, text }) => (
        <section key={product.id}>
          <figure>
            <img
              src={product.imageUrl}
              alt={imageDescription(product)}
              width="420"
              height="280"
              loading="lazy"
            />
            <figcaption>
              <a href={product.imageSource}>{product.imageCredit}</a>
              {product.imageLicense && (
                <>
                  {" "}
                  · <a href={product.imageLicense}>Licence</a>
                </>
              )}
            </figcaption>
          </figure>
          <div>
            <span className="eyebrow">{product.year}</span>
            <h2>{title}</h2>
            <p>{text}</p>
            <a href={productPath(product)}>{product.name} ↗</a>
          </div>
        </section>
      ))}
      <a className="primary" href={familyPath(story.family)}>
        Explore the {story.family} family →
      </a>
    </article>
  );
}
