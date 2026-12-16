import Lottie from "lottie-react";
import defaultAnimation from "../../assets/NoDataFound.json";

const NoDataAnimation = ({ animationData = defaultAnimation }) => (
  <Lottie animationData={animationData} loop autoplay />
);

export default NoDataAnimation;
