import { Button} from "@/components/ui/button";
import {Label} from "@/components/ui/label";

const page = () => {
  return (
    <div>
      <Label htmlFor="my-input">My Input</Label>
      <input id="my-input" />
      <Button >Click me</Button>
    </div>

  );
};

export default page;
