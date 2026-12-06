import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { TAB_KEY } from "../constants/Common.constants";
import allReducers from "../slice";
import { setSelectedSideBar } from "../slice/UIState.reducer";
import HelpButton from "./HelpButton";

test("opens help for the screen that's open", async () => {
  const store = configureStore({ reducer: allReducers });
  store.dispatch(
    setSelectedSideBar({ key: TAB_KEY.setting, name: TAB_KEY.setting })
  );
  render(
    <Provider store={store}>
      <HelpButton compact />
    </Provider>
  );

  act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
  });
  expect(await screen.findByText("How help works")).toBeInTheDocument();
  expect(screen.getByText(/Backup & Transfer:/)).toBeInTheDocument();
});
